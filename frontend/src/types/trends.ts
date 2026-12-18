export type TrendTaxRegime = 'CPF' | 'MEI';
export type TrendMarketplace = 'SHOPEE' | 'MERCADO_LIVRE' | 'OTHER';
export type SeasonalStatus = 'ON_TRACK' | 'START_NOW' | 'LOCAL_ONLY';

export interface TrendKeywordItem {
  id: number;
  term: string;
  seed: string;
  source: string;
  isNew: boolean;
  active: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface TrendRadarItem {
  id: number;
  keywordId: number;
  term: string;
  seed: string;
  isNew: boolean;
  snapshotDate: string;
  provider: string;
  listingsCount: number;
  totalSales: number;
  salesDelta24h: number;
  strongListingsCount: number;
  typicalPrice: string;
  ipRisk: boolean;
  ipRiskTerms: string[];
  opportunityScore: number;
  leaderTitle: string | null;
  leaderUrl: string | null;
  leaderImageUrl: string | null;
  leaderPrice: string | null;
  leaderSales: number;
  leaderMarketplace: string | null;
}

export interface TrendCostProfile {
  id: number;
  name: string;
  printerModel: string;
  printerPowerWatts: number;
  filamentCostPerKg: string;
  kwhCost: string;
  packagingCost: string;
  taxRegime: TrendTaxRegime;
  shopeeCommissionPct: string;
  shopeeFixedFee: string;
  mlCommissionPct: string;
  mlFixedFee: string;
  optionalTaxPct: string;
}

export interface ProductAnalysisResult {
  listing: {
    title: string;
    marketplace: TrendMarketplace;
    productUrl: string | null;
    externalId: string | null;
    price: number;
    sales: number;
    reviews: number;
    rating: number | null;
  };
  inputs: {
    weightGrams: number;
    printTimeMinutes: number;
    taxRegime: TrendTaxRegime;
  };
  detectedKitQuantity?: number;
  feeTierDescription?: string;
  costBreakdown: {
    filamentCost: number;
    energyCost: number;
    packagingCost: number;
    marketplaceCommission: number;
    marketplaceFixedFee: number;
    marketplaceFeeTotal: number;
    taxCost: number;
    totalCost: number;
  };
  profitability: {
    netProfit: number;
    marginPct: number;
    profitPerHour: number;
  };
  ipRisk: boolean;
  ipRiskTerms: string[];
  profileUsed: TrendCostProfile;
}

export interface WatchedProductSnapshotItem {
  id: number;
  watchedProductId: number;
  snapshotDate: string;
  price: string;
  salesCount: number;
  salesDelta: number;
}

export interface WatchedProductItem {
  id: number;
  title: string;
  marketplace: TrendMarketplace;
  productUrl: string | null;
  externalId: string | null;
  currentPrice: string;
  currentSales: number;
  dailySalesVelocity: string;
  rating: string | null;
  reviewsCount: number;
  estimatedWeightGrams: string | null;
  estimatedPrintMinutes: number | null;
  estimatedNetProfit: string | null;
  estimatedProfitPerHour: string | null;
  lastCheckedAt: string;
  snapshots: WatchedProductSnapshotItem[];
}

export interface SeasonalEventItem {
  id: number;
  name: string;
  eventDate: string;
  leadTimeDays: number;
  suggestedProducts: string[];
  notes: string | null;
  daysRemaining: number;
  startPrintingDate: string;
  status: SeasonalStatus;
  statusLabel: string;
}

export type RankingCategory =
  | 'utilitario'
  | 'brinquedo'
  | 'religioso'
  | 'decoracao'
  | 'sazonal';

export interface CuratedRankingItem {
  id: string;
  title: string;
  category: RankingCategory;
  badges: string[];
  searchQuery: string;
  description: string;
  whyRecommended: string;
  estimatedMonthlySearches: string;
  estimatedMonthlySales: string;
  estimatedMonthlyRevenue: string;
  printingTip: string;
  brandWarning: string | null;
  shopeeSearchUrl: string;
  makerWorldUrl: string;
  previewImageUrl: string | null;
  previewVideoUrl: string | null;
  suggestedWeightGrams: number;
  suggestedMinutes: number;
  suggestedPrice: number;
}
