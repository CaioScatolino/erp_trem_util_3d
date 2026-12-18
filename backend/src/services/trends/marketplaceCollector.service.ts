import crypto from 'crypto';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../config/database';
import { env } from '../../config/env';
import { trendKeywords, trendMarketSnapshots } from '../../db/schema';
import { parseJsonArray } from '../../utils/json';
import {
  isNon3DListing,
  MarketplaceListing,
  opportunityScoreService,
} from './opportunityScore.service';

export interface MarketplaceProvider {
  readonly name: string;
  search(term: string): Promise<MarketplaceListing[]>;
}

interface MlSearchResultItem {
  title?: string;
  price?: number;
  sold_quantity?: number;
  permalink?: string;
  thumbnail?: string;
}

export class MercadoLivreProvider implements MarketplaceProvider {
  public readonly name = 'MERCADO_LIVRE';

  public async search(term: string): Promise<MarketplaceListing[]> {
    try {
      const url = `https://api.mercadolibre.com/sites/MLB/search?q=${encodeURIComponent(
        term
      )}&limit=15`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'TremUtil3D-Radar/1.0',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) return [];

      const json = (await response.json()) as { results?: MlSearchResultItem[] };
      if (!Array.isArray(json.results)) return [];

      return json.results
        .filter((item) => item.title && typeof item.price === 'number')
        .map((item) => ({
          title: String(item.title),
          price: Number(item.price),
          salesCount: Number(item.sold_quantity ?? 0),
          url: item.permalink ?? null,
          imageUrl: item.thumbnail ?? null,
          marketplace: 'MERCADO_LIVRE' as const,
        }));
    } catch {
      return [];
    }
  }
}

interface ShopeeOfferNode {
  productName?: string;
  priceMin?: string | number;
  priceMax?: string | number;
  sales?: number;
  imageUrl?: string;
  offerLink?: string;
  productLink?: string;
}

export class ShopeeAffiliateProvider implements MarketplaceProvider {
  public readonly name = 'SHOPEE';

  public isConfigured(): boolean {
    return Boolean(env.SHOPEE_APP_ID && env.SHOPEE_SECRET);
  }

  public async search(term: string): Promise<MarketplaceListing[]> {
    if (!this.isConfigured()) {
      return [];
    }

    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const query = `query {
        productOfferV2(keyword: ${JSON.stringify(term)}, sortType: 2, limit: 15) {
          nodes {
            productName
            priceMin
            priceMax
            sales
            imageUrl
            offerLink
            productLink
          }
        }
      }`;

      const payload = JSON.stringify({ query });
      const signFactor = `${env.SHOPEE_APP_ID}${timestamp}${payload}${env.SHOPEE_SECRET}`;
      const signature = crypto.createHash('sha256').update(signFactor).digest('hex');

      const response = await fetch('https://open-api.affiliate.shopee.com.br/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `SHA256 Credential=${env.SHOPEE_APP_ID}, Timestamp=${timestamp}, Signature=${signature}`,
        },
        body: payload,
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) return [];

      const json = (await response.json()) as {
        data?: { productOfferV2?: { nodes?: ShopeeOfferNode[] } };
      };
      const nodes = json.data?.productOfferV2?.nodes;
      if (!Array.isArray(nodes)) return [];

      return nodes
        .filter((n) => n.productName)
        .map((n) => ({
          title: String(n.productName),
          price: Number(n.priceMin ?? n.priceMax ?? 0),
          salesCount: Number(n.sales ?? 0),
          url: n.offerLink ?? n.productLink ?? null,
          imageUrl: n.imageUrl ?? null,
          marketplace: 'SHOPEE' as const,
        }));
    } catch {
      return [];
    }
  }
}

export class MockMarketplaceProvider implements MarketplaceProvider {
  public readonly name = 'MOCK';

  public async search(term: string): Promise<MarketplaceListing[]> {
    // Deterministic hash so repeated daily runs produce stable prices and subtle growth
    let hash = 0;
    for (let i = 0; i < term.length; i += 1) {
      hash = (hash * 31 + term.charCodeAt(i)) >>> 0;
    }

    const basePrice = 19.9 + (hash % 45);
    const daySeed = new Date().getUTCDate();
    const listingsCount = 5 + (hash % 6);
    const results: MarketplaceListing[] = [];

    for (let i = 0; i < listingsCount; i += 1) {
      const salesBase = 60 + ((hash >> (i % 8)) % 1400);
      const dailyBump = i === 0 ? daySeed * 2 : daySeed % 5;
      results.push({
        title: `${term.toUpperCase()} — Modelo ${i + 1} Impressão 3D`,
        price: Math.round((basePrice + i * 4.5) * 100) / 100,
        salesCount: salesBase + dailyBump,
        url: null,
        marketplace: 'MOCK',
      });
    }

    return results;
  }
}

export function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export class MarketplaceCollectorService {
  private readonly mlProvider = new MercadoLivreProvider();
  private readonly shopeeProvider = new ShopeeAffiliateProvider();
  private readonly mockProvider = new MockMarketplaceProvider();

  public async collectForTerm(term: string): Promise<{
    listings: MarketplaceListing[];
    provider: string;
  }> {
    const [shopeeListings, mlListings] = await Promise.all([
      this.shopeeProvider.search(term),
      this.mlProvider.search(term),
    ]);

    const combined = [...shopeeListings, ...mlListings].filter(
      (item) => !isNon3DListing(item.title)
    );
    if (combined.length > 0) {
      const provider =
        shopeeListings.length > 0 && mlListings.length > 0
          ? 'SHOPEE+MERCADO_LIVRE'
          : shopeeListings.length > 0
          ? 'SHOPEE'
          : 'MERCADO_LIVRE';
      return { listings: combined, provider };
    }

    const mockListings = await this.mockProvider.search(term);
    return { listings: mockListings, provider: 'MOCK' };
  }

  public async collectSnapshotsForKeywords(limit = 35): Promise<{
    snapshotsSaved: number;
    snapshotDate: string;
  }> {
    const today = new Date();
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const todayStr = formatIsoDate(today);
    const yesterdayStr = formatIsoDate(yesterday);

    const keywords = await db
      .select()
      .from(trendKeywords)
      .where(eq(trendKeywords.active, true))
      .orderBy(desc(trendKeywords.isNew), desc(trendKeywords.lastSeenAt))
      .limit(limit);

    let snapshotsSaved = 0;

    for (const kw of keywords) {
      const { listings, provider } = await this.collectForTerm(kw.term);

      const [prevSnapshot] = await db
        .select()
        .from(trendMarketSnapshots)
        .where(
          and(
            eq(trendMarketSnapshots.keywordId, kw.id),
            eq(trendMarketSnapshots.snapshotDate, yesterdayStr)
          )
        )
        .limit(1);

      const evaluation = opportunityScoreService.evaluateOpportunity({
        term: kw.term,
        listings,
        previousTotalSales: prevSnapshot?.totalSales ?? 0,
      });

      const [existingToday] = await db
        .select()
        .from(trendMarketSnapshots)
        .where(
          and(
            eq(trendMarketSnapshots.keywordId, kw.id),
            eq(trendMarketSnapshots.snapshotDate, todayStr)
          )
        )
        .limit(1);

      const values = {
        keywordId: kw.id,
        snapshotDate: todayStr,
        provider,
        listingsCount: evaluation.listingsCount,
        totalSales: evaluation.totalSales,
        salesDelta24h: evaluation.salesDelta24h,
        strongListingsCount: evaluation.strongListingsCount,
        typicalPrice: evaluation.typicalPrice.toFixed(2),
        ipRisk: evaluation.ipRisk,
        ipRiskTerms: evaluation.ipRiskTerms,
        opportunityScore: evaluation.opportunityScore,
        leaderTitle: evaluation.leader?.title?.slice(0, 255) ?? null,
        leaderUrl: evaluation.leader?.url?.slice(0, 600) ?? null,
        leaderImageUrl: evaluation.leader?.imageUrl?.slice(0, 700) ?? null,
        leaderPrice:
          evaluation.leader !== null ? evaluation.leader.price.toFixed(2) : null,
        leaderSales: evaluation.leader?.salesCount ?? 0,
        leaderMarketplace: evaluation.leader?.marketplace ?? null,
      };

      if (existingToday) {
        await db
          .update(trendMarketSnapshots)
          .set(values)
          .where(eq(trendMarketSnapshots.id, existingToday.id));
      } else {
        await db.insert(trendMarketSnapshots).values(values);
      }

      snapshotsSaved += 1;
    }

    return { snapshotsSaved, snapshotDate: todayStr };
  }

  public async getRadar(options: {
    hideIpRisk?: boolean;
    minScore?: number;
  } = {}) {
    const rows = await db
      .select({
        id: trendMarketSnapshots.id,
        keywordId: trendMarketSnapshots.keywordId,
        term: trendKeywords.term,
        seed: trendKeywords.seed,
        isNew: trendKeywords.isNew,
        snapshotDate: trendMarketSnapshots.snapshotDate,
        provider: trendMarketSnapshots.provider,
        listingsCount: trendMarketSnapshots.listingsCount,
        totalSales: trendMarketSnapshots.totalSales,
        salesDelta24h: trendMarketSnapshots.salesDelta24h,
        strongListingsCount: trendMarketSnapshots.strongListingsCount,
        typicalPrice: trendMarketSnapshots.typicalPrice,
        ipRisk: trendMarketSnapshots.ipRisk,
        ipRiskTerms: trendMarketSnapshots.ipRiskTerms,
        opportunityScore: trendMarketSnapshots.opportunityScore,
        leaderTitle: trendMarketSnapshots.leaderTitle,
        leaderUrl: trendMarketSnapshots.leaderUrl,
        leaderImageUrl: trendMarketSnapshots.leaderImageUrl,
        leaderPrice: trendMarketSnapshots.leaderPrice,
        leaderSales: trendMarketSnapshots.leaderSales,
        leaderMarketplace: trendMarketSnapshots.leaderMarketplace,
      })
      .from(trendMarketSnapshots)
      .innerJoin(trendKeywords, eq(trendMarketSnapshots.keywordId, trendKeywords.id))
      .orderBy(desc(trendMarketSnapshots.snapshotDate), desc(trendMarketSnapshots.opportunityScore))
      .limit(150);

    // Deduplicate to latest snapshot per keyword
    const seenKeywords = new Set<number>();
    const latest = [];
    for (const row of rows) {
      if (seenKeywords.has(row.keywordId)) continue;
      seenKeywords.add(row.keywordId);

      if (options.hideIpRisk && row.ipRisk) continue;
      if (options.minScore !== undefined && row.opportunityScore < options.minScore) continue;

      latest.push({
        ...row,
        ipRiskTerms: parseJsonArray<string>(row.ipRiskTerms),
      });
    }

    return latest.sort((a, b) => b.opportunityScore - a.opportunityScore);
  }
}

export const marketplaceCollectorService = new MarketplaceCollectorService();
