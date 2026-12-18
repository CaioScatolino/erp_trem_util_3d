export interface MarketplaceListing {
  title: string;
  price: number;
  salesCount: number;
  url: string | null;
  imageUrl?: string | null;
  marketplace: 'SHOPEE' | 'MERCADO_LIVRE' | 'MOCK';
}

const NON_3D_REGEX =
  /\b(papel|acrilico|mdf|feltro|tecido|pelucia|eva|sabonetes?|adesivos?|dtf|vidro|porcelana|ceramica|madeira|lousa|gesso|biscuit|croche|tnt|inox|lamicote|vinil|papelao|velas?|trico|gravad[ao]|laser|backlight|lente|ampliadora|quadros?\s+decorativos?|nao\s+e\s+3d)\b/i;

export function isNon3DListing(title: string): boolean {
  const normalized = normalizeText(title);
  return NON_3D_REGEX.test(normalized);
}

export interface OpportunityEvaluationInput {
  term: string;
  listings: MarketplaceListing[];
  previousTotalSales?: number;
}

export interface OpportunityEvaluationResult {
  listingsCount: number;
  totalSales: number;
  salesDelta24h: number;
  strongListingsCount: number;
  typicalPrice: number;
  ipRisk: boolean;
  ipRiskTerms: string[];
  opportunityScore: number;
  leader: MarketplaceListing | null;
}

const IP_BLOCKLIST: string[] = [
  'marvel',
  'disney',
  'pokemon',
  'pokémon',
  'harry potter',
  'nintendo',
  'super mario',
  'mario bros',
  'pikachu',
  'star wars',
  'batman',
  'homem aranha',
  'homem-aranha',
  'spider man',
  'spider-man',
  'barbie',
  'hello kitty',
  'lego',
  'nike',
  'adidas',
  'apple',
  'playstation',
  'xbox',
  'naruto',
  'dragon ball',
  'one piece',
  'stitch',
  'mickey',
  'minnie',
  'frozen',
  'hot wheels',
  'funko',
  'minecraft',
  'roblox',
  'sonic',
  'zelda',
  'vingadores',
  'avengers',
  'dc comics',
  'homem de ferro',
  'iron man',
  'deadpool',
  'wolverine',
  'goku',
  'luffy',
];

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export class OpportunityScoreService {
  public detectIpRisk(text: string): { ipRisk: boolean; matchedTerms: string[] } {
    const normalized = normalizeText(text);
    const matched = new Set<string>();

    for (const brand of IP_BLOCKLIST) {
      const normalizedBrand = normalizeText(brand);
      const regex = new RegExp(`\\b${normalizedBrand.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'i');
      if (regex.test(normalized)) {
        matched.add(brand);
      }
    }

    const matchedTerms = Array.from(matched);
    return {
      ipRisk: matchedTerms.length > 0,
      matchedTerms,
    };
  }

  public calculateMedian(values: number[]): number {
    const valid = values.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
    if (valid.length === 0) return 0;

    const mid = Math.floor(valid.length / 2);
    const median =
      valid.length % 2 === 0 ? (valid[mid - 1] + valid[mid]) / 2 : valid[mid];
    return Math.round(median * 100) / 100;
  }

  public evaluateOpportunity(input: OpportunityEvaluationInput): OpportunityEvaluationResult {
    const { term, listings, previousTotalSales = 0 } = input;

    const totalSales = listings.reduce((sum, item) => sum + Math.max(0, item.salesCount), 0);
    const salesDelta24h = previousTotalSales > 0 ? totalSales - previousTotalSales : 0;
    const strongListingsCount = listings.filter((item) => item.salesCount >= 1000).length;
    const typicalPrice = this.calculateMedian(listings.map((item) => item.price));

    const leader =
      listings.length > 0
        ? [...listings].sort((a, b) => b.salesCount - a.salesCount)[0]
        : null;

    const combinedText = `${term} ${leader?.title ?? ''}`;
    const ipCheck = this.detectIpRisk(combinedText);

    // 1. Demand component (0..40)
    let demandPoints = 0;
    if (totalSales > 0) {
      demandPoints = Math.min(40, Math.round(Math.log10(totalSales + 1) * 10));
    }

    // 2. Growth 24h component (0..30)
    let growthPoints = 0;
    if (salesDelta24h > 0) {
      growthPoints = Math.min(30, Math.round(Math.log10(salesDelta24h + 1) * 12));
    } else if (previousTotalSales === 0 && totalSales >= 100) {
      // Initial baseline day: modest signal based on active demand
      growthPoints = Math.min(12, Math.round(Math.log10(totalSales) * 4));
    }

    // 3. Low competition component (0..30): fewer >=1000-sales listings = higher blue-ocean score
    let competitionPoints = 30;
    if (listings.length === 0) {
      competitionPoints = 10;
    } else if (strongListingsCount >= 5) {
      competitionPoints = 4;
    } else if (strongListingsCount === 4) {
      competitionPoints = 10;
    } else if (strongListingsCount === 3) {
      competitionPoints = 16;
    } else if (strongListingsCount === 2) {
      competitionPoints = 22;
    } else if (strongListingsCount === 1) {
      competitionPoints = 26;
    }

    let rawScore = demandPoints + growthPoints + competitionPoints;

    if (ipCheck.ipRisk) {
      rawScore = Math.min(40, Math.max(0, rawScore - 45));
    }

    const opportunityScore = Math.max(0, Math.min(100, rawScore));

    return {
      listingsCount: listings.length,
      totalSales,
      salesDelta24h,
      strongListingsCount,
      typicalPrice,
      ipRisk: ipCheck.ipRisk,
      ipRiskTerms: ipCheck.matchedTerms,
      opportunityScore,
      leader,
    };
  }
}

export const opportunityScoreService = new OpportunityScoreService();
