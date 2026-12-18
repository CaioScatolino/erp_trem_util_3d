import { eq } from 'drizzle-orm';
import { db } from '../../config/database';
import { TrendCostProfile, trendCostProfiles } from '../../db/schema';
import { opportunityScoreService } from './opportunityScore.service';

export type MarketplaceType = 'SHOPEE' | 'MERCADO_LIVRE' | 'OTHER';
export type TaxRegime = 'CPF' | 'MEI';

export interface AnalyzeProductInput {
  url?: string;
  pastedText?: string;
  title?: string;
  price?: number;
  sales?: number;
  reviews?: number;
  rating?: number;
  marketplace?: MarketplaceType;
  weightGrams: number;
  printTimeMinutes: number;
  taxRegime?: TaxRegime;
  includeOptionalTax?: boolean;
}

export interface UpdateCostProfileInput {
  name?: string;
  printerModel?: string;
  printerPowerWatts?: number;
  filamentCostPerKg?: number;
  kwhCost?: number;
  packagingCost?: number;
  taxRegime?: TaxRegime;
  shopeeCommissionPct?: number;
  shopeeFixedFee?: number;
  mlCommissionPct?: number;
  mlFixedFee?: number;
  optionalTaxPct?: number;
}

export interface ParsedListingData {
  title: string;
  marketplace: MarketplaceType;
  externalId: string | null;
  price: number;
  sales: number;
  reviews: number;
  rating: number | null;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseBrazilianNumber(raw: string): number {
  const cleaned = raw.trim().replace(/\./g, '').replace(',', '.');
  const num = Number(cleaned);
  return Number.isNaN(num) ? 0 : num;
}

export function detectMarketplaceFromUrl(url?: string): MarketplaceType {
  if (!url) return 'OTHER';
  const lower = url.toLowerCase();
  if (lower.includes('shopee')) return 'SHOPEE';
  if (lower.includes('mercadolivre') || lower.includes('mercadolibre')) {
    return 'MERCADO_LIVRE';
  }
  return 'OTHER';
}

export function detectKitQuantity(title: string): number {
  const s = title
    .toLowerCase()
    .replace(/\d+(?:[.,]\d+)?\s?(cm|mm|g|kg|m|ml)\b/g, ' ');

  const patterns = [
    /kit\s*(?:com|c\/|de)?\s*(\d{1,3})\b/,
    /\b(\d{1,3})\s*(?:un|und|unid|unidades?|p[cç]s|pe[cç]as|itens|miniaturas?|chaveiros?|lembrancinhas?|enfeites?|fidgets?)\b/,
    /(?:com|c\/)\s*(\d{1,3})\s*(?:un|und|unid|unidades?|p[cç]s|pe[cç]as|itens)?\b/,
    /\b(\d{1,3})\s*x\b/,
    /conjunto\s*(?:com|de)?\s*(\d{1,3})\b/,
  ];

  for (const regex of patterns) {
    const m = s.match(regex);
    if (m?.[1]) {
      const n = parseInt(m[1], 10);
      if (n >= 2 && n <= 200) return n;
    }
  }
  if (/\b(par|dupla|casal)\b/.test(s)) return 2;
  if (/\btrio\b/.test(s)) return 3;
  return 1;
}

export function calculateShopeeTieredFee(
  price: number,
  isCpf: boolean
): { pct: number; fixedFee: number; label: string } {
  let pct = 14;
  let fixedFee = 26;

  if (price < 80) {
    pct = 20;
    fixedFee = 4;
  } else if (price < 100) {
    pct = 14;
    fixedFee = 16;
  } else if (price < 200) {
    pct = 14;
    fixedFee = 20;
  }

  if (isCpf) {
    fixedFee += 3;
  }

  return {
    pct,
    fixedFee,
    label: `Shopee ${pct}% + R$ ${fixedFee.toFixed(2).replace('.', ',')}${isCpf ? ' (CPF)' : ' (MEI/CNPJ)'}`,
  };
}

export function calculateMlTieredFee(
  price: number
): { pct: number; fixedFee: number; label: string } {
  const pct = 12;
  let fixedFee = 0;

  if (price > 0 && price < 12.5) {
    fixedFee = roundMoney(price / 2);
  } else if (price < 29) {
    fixedFee = 6.25;
  } else if (price < 50) {
    fixedFee = 6.5;
  } else if (price < 79) {
    fixedFee = 6.75;
  }

  return {
    pct,
    fixedFee,
    label: `ML Clássico ${pct}%${fixedFee > 0 ? ` + R$ ${fixedFee.toFixed(2).replace('.', ',')}` : ' (frete grátis >= R$79)'}`,
  };
}

export class ProductAnalyzerService {
  public async getDefaultCostProfile(): Promise<TrendCostProfile> {
    const [existing] = await db
      .select()
      .from(trendCostProfiles)
      .where(eq(trendCostProfiles.isDefault, true))
      .limit(1);

    if (existing) {
      return existing;
    }

    const [inserted] = await db
      .insert(trendCostProfiles)
      .values({
        name: 'Bambu Lab A1 Mini (PETG Padrão)',
        printerModel: 'Bambu Lab A1 Mini',
        printerPowerWatts: 150,
        filamentCostPerKg: '95.00',
        kwhCost: '0.9500',
        packagingCost: '2.50',
        taxRegime: 'MEI',
        shopeeCommissionPct: '20.00',
        shopeeFixedFee: '4.00',
        mlCommissionPct: '16.50',
        mlFixedFee: '6.00',
        optionalTaxPct: '0.00',
        isDefault: true,
      })
      .$returningId();

    const [created] = await db
      .select()
      .from(trendCostProfiles)
      .where(eq(trendCostProfiles.id, inserted.id))
      .limit(1);

    return created;
  }

  public async updateDefaultCostProfile(
    input: UpdateCostProfileInput
  ): Promise<TrendCostProfile> {
    const profile = await this.getDefaultCostProfile();

    await db
      .update(trendCostProfiles)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.printerModel !== undefined
          ? { printerModel: input.printerModel.trim() }
          : {}),
        ...(input.printerPowerWatts !== undefined
          ? { printerPowerWatts: input.printerPowerWatts }
          : {}),
        ...(input.filamentCostPerKg !== undefined
          ? { filamentCostPerKg: input.filamentCostPerKg.toFixed(2) }
          : {}),
        ...(input.kwhCost !== undefined ? { kwhCost: input.kwhCost.toFixed(4) } : {}),
        ...(input.packagingCost !== undefined
          ? { packagingCost: input.packagingCost.toFixed(2) }
          : {}),
        ...(input.taxRegime !== undefined ? { taxRegime: input.taxRegime } : {}),
        ...(input.shopeeCommissionPct !== undefined
          ? { shopeeCommissionPct: input.shopeeCommissionPct.toFixed(2) }
          : {}),
        ...(input.shopeeFixedFee !== undefined
          ? { shopeeFixedFee: input.shopeeFixedFee.toFixed(2) }
          : {}),
        ...(input.mlCommissionPct !== undefined
          ? { mlCommissionPct: input.mlCommissionPct.toFixed(2) }
          : {}),
        ...(input.mlFixedFee !== undefined
          ? { mlFixedFee: input.mlFixedFee.toFixed(2) }
          : {}),
        ...(input.optionalTaxPct !== undefined
          ? { optionalTaxPct: input.optionalTaxPct.toFixed(2) }
          : {}),
      })
      .where(eq(trendCostProfiles.id, profile.id));

    return this.getDefaultCostProfile();
  }

  public parsePastedListingText(text: string): Partial<ParsedListingData> {
    const result: Partial<ParsedListingData> = {};
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length > 0) {
      const titleCandidate = lines.find(
        (l) => !/^R\$\s*[\d.,]+$/i.test(l) && l.length >= 6
      );
      if (titleCandidate) {
        result.title = titleCandidate.slice(0, 255);
      }
    }

    // Price: R$ 49,90 or R$ 1.290,00
    const priceMatch = text.match(/R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{1,2})?)/i);
    if (priceMatch?.[1]) {
      result.price = parseBrazilianNumber(priceMatch[1]);
    }

    // Sales: "1,2 mil vendidos" / "+500 vendidos" / "230 vendido(s)"
    const milSalesMatch = text.match(/(\d+(?:[.,]\d+)?)\s*mil\s*vendid[oa]s?/i);
    if (milSalesMatch?.[1]) {
      result.sales = Math.round(parseBrazilianNumber(milSalesMatch[1]) * 1000);
    } else {
      const salesMatch = text.match(/\+?(\d+(?:\.\d+)?)\s*vendid[oa]s?/i);
      if (salesMatch?.[1]) {
        result.sales = Number(salesMatch[1].replace(/\./g, ''));
      }
    }

    // Reviews: "(142 avaliações)" or "142 opiniões" or "85 avaliações"
    const reviewsMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:avalia[cç][oõ]es|opini[oõ]es|reviews)/i);
    if (reviewsMatch?.[1]) {
      result.reviews = Number(reviewsMatch[1].replace(/\./g, ''));
    }

    // Rating: "4,9" or "4.8" near start or before star/avaliações
    const ratingMatch = text.match(/\b([1-5][.,]\d)\b/);
    if (ratingMatch?.[1]) {
      const val = Number(ratingMatch[1].replace(',', '.'));
      if (val >= 1 && val <= 5) {
        result.rating = val;
      }
    }

    return result;
  }

  public async fetchMercadoLivreItemByUrl(url: string): Promise<Partial<ParsedListingData> | null> {
    const mlbMatch = url.match(/MLB-?(\d+)/i);
    if (!mlbMatch?.[1]) return null;
    const itemId = `MLB${mlbMatch[1]}`;

    try {
      const response = await fetch(`https://api.mercadolibre.com/items/${itemId}`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return null;
      const item = (await response.json()) as {
        id?: string;
        title?: string;
        price?: number;
        sold_quantity?: number;
      };
      return {
        externalId: item.id ?? itemId,
        title: item.title,
        price: typeof item.price === 'number' ? item.price : undefined,
        sales: typeof item.sold_quantity === 'number' ? item.sold_quantity : undefined,
        marketplace: 'MERCADO_LIVRE',
      };
    } catch {
      return { externalId: itemId, marketplace: 'MERCADO_LIVRE' };
    }
  }

  public async analyzeProduct(input: AnalyzeProductInput) {
    const profile = await this.getDefaultCostProfile();

    const detectedFromUrl = detectMarketplaceFromUrl(input.url);
    let marketplace: MarketplaceType =
      input.marketplace ?? (detectedFromUrl !== 'OTHER' ? detectedFromUrl : 'SHOPEE');

    let externalId: string | null = null;
    let parsedTitle = input.title?.trim() ?? '';
    let parsedPrice = input.price;
    let parsedSales = input.sales;
    let parsedReviews = input.reviews;
    let parsedRating = input.rating ?? null;

    if (input.pastedText?.trim()) {
      const fromText = this.parsePastedListingText(input.pastedText);
      if (!parsedTitle && fromText.title) parsedTitle = fromText.title;
      if (parsedPrice === undefined && fromText.price !== undefined) parsedPrice = fromText.price;
      if (parsedSales === undefined && fromText.sales !== undefined) parsedSales = fromText.sales;
      if (parsedReviews === undefined && fromText.reviews !== undefined) {
        parsedReviews = fromText.reviews;
      }
      if (parsedRating === null && fromText.rating !== undefined) {
        parsedRating = fromText.rating;
      }
    }

    if (input.url && marketplace === 'MERCADO_LIVRE' && (!parsedTitle || parsedPrice === undefined)) {
      const fromMl = await this.fetchMercadoLivreItemByUrl(input.url);
      if (fromMl) {
        externalId = fromMl.externalId ?? null;
        if (!parsedTitle && fromMl.title) parsedTitle = fromMl.title;
        if (parsedPrice === undefined && fromMl.price !== undefined) parsedPrice = fromMl.price;
        if (parsedSales === undefined && fromMl.sales !== undefined) parsedSales = fromMl.sales;
      }
    }

    const finalTitle = parsedTitle || 'Produto 3D em Análise';
    const finalPrice = Math.max(0, parsedPrice ?? 0);
    const finalSales = Math.max(0, parsedSales ?? 0);
    const finalReviews = Math.max(0, parsedReviews ?? 0);
    const taxRegime = input.taxRegime ?? profile.taxRegime;

    // Costs
    const filamentCostPerGram = Number(profile.filamentCostPerKg) / 1000;
    const filamentCost = roundMoney(input.weightGrams * filamentCostPerGram);

    const hours = input.printTimeMinutes / 60;
    const kwhUsed = (profile.printerPowerWatts / 1000) * hours;
    const energyCost = roundMoney(kwhUsed * Number(profile.kwhCost));

    const packagingCost = roundMoney(Number(profile.packagingCost));

    // Marketplace fees using real tiered brackets for Shopee and Mercado Livre
    let commissionPct = 0;
    let fixedFee = 0;
    let feeTierDescription = 'Venda direta (sem taxa de marketplace)';
    if (marketplace === 'SHOPEE') {
      const shopeeFee = calculateShopeeTieredFee(finalPrice, taxRegime === 'CPF');
      commissionPct = shopeeFee.pct;
      fixedFee = shopeeFee.fixedFee;
      feeTierDescription = shopeeFee.label;
    } else if (marketplace === 'MERCADO_LIVRE') {
      const mlFee = calculateMlTieredFee(finalPrice);
      commissionPct = mlFee.pct;
      fixedFee = mlFee.fixedFee;
      feeTierDescription = mlFee.label;
    }

    const detectedKitQuantity = detectKitQuantity(finalTitle);

    const marketplaceCommission = roundMoney(finalPrice * (commissionPct / 100));
    const marketplaceFeeTotal = roundMoney(marketplaceCommission + fixedFee);

    const taxPct =
      input.includeOptionalTax === false ? 0 : Number(profile.optionalTaxPct);
    const taxCost = roundMoney(finalPrice * (taxPct / 100));

    const totalCost = roundMoney(
      filamentCost + energyCost + packagingCost + marketplaceFeeTotal + taxCost
    );
    const netProfit = roundMoney(finalPrice - totalCost);
    const marginPct = finalPrice > 0 ? roundMoney((netProfit / finalPrice) * 100) : 0;
    const profitPerHour = hours > 0 ? roundMoney(netProfit / hours) : 0;

    const ipCheck = opportunityScoreService.detectIpRisk(finalTitle);

    return {
      listing: {
        title: finalTitle,
        marketplace,
        productUrl: input.url ?? null,
        externalId,
        price: finalPrice,
        sales: finalSales,
        reviews: finalReviews,
        rating: parsedRating,
      },
      inputs: {
        weightGrams: input.weightGrams,
        printTimeMinutes: input.printTimeMinutes,
        taxRegime,
      },
      detectedKitQuantity,
      feeTierDescription,
      costBreakdown: {
        filamentCost,
        energyCost,
        packagingCost,
        marketplaceCommission,
        marketplaceFixedFee: roundMoney(fixedFee),
        marketplaceFeeTotal,
        taxCost,
        totalCost,
      },
      profitability: {
        netProfit,
        marginPct,
        profitPerHour,
      },
      ipRisk: ipCheck.ipRisk,
      ipRiskTerms: ipCheck.matchedTerms,
      profileUsed: profile,
    };
  }
}

export const productAnalyzerService = new ProductAnalyzerService();
