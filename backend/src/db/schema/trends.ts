import { sql } from 'drizzle-orm';
import {
  mysqlTable,
  bigint,
  varchar,
  int,
  decimal,
  boolean,
  json,
  mysqlEnum,
  timestamp,
  uniqueIndex,
  index,
  foreignKey,
} from 'drizzle-orm/mysql-core';

export const taxRegimeEnum = mysqlEnum('tax_regime', ['CPF', 'MEI']);
export const marketplaceEnum = mysqlEnum('marketplace', ['SHOPEE', 'MERCADO_LIVRE', 'OTHER']);

export const trendKeywords = mysqlTable(
  'trend_keywords',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    term: varchar('term', { length: 220 }).notNull(),
    seed: varchar('seed', { length: 120 }).notNull(),
    source: varchar('source', { length: 50 }).notNull().default('GOOGLE_AUTOCOMPLETE'),
    isNew: boolean('is_new').notNull().default(true),
    active: boolean('active').notNull().default(true),
    firstSeenAt: timestamp('first_seen_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    lastSeenAt: timestamp('last_seen_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex('uq_trend_keywords_term').on(table.term),
    index('idx_trend_keywords_is_new').on(table.isNew),
    index('idx_trend_keywords_seed').on(table.seed),
  ]
);

export const trendMarketSnapshots = mysqlTable(
  'trend_market_snapshots',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    keywordId: bigint('keyword_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => trendKeywords.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    snapshotDate: varchar('snapshot_date', { length: 10 }).notNull(),
    provider: varchar('provider', { length: 40 }).notNull().default('HYBRID'),
    listingsCount: int('listings_count').notNull().default(0),
    totalSales: int('total_sales').notNull().default(0),
    salesDelta24h: int('sales_delta_24h').notNull().default(0),
    strongListingsCount: int('strong_listings_count').notNull().default(0),
    typicalPrice: decimal('typical_price', { precision: 10, scale: 2 }).notNull().default('0.00'),
    ipRisk: boolean('ip_risk').notNull().default(false),
    ipRiskTerms: json('ip_risk_terms').$type<string[]>().notNull(),
    opportunityScore: int('opportunity_score').notNull().default(0),
    leaderTitle: varchar('leader_title', { length: 255 }),
    leaderUrl: varchar('leader_url', { length: 600 }),
    leaderImageUrl: varchar('leader_image_url', { length: 700 }),
    leaderPrice: decimal('leader_price', { precision: 10, scale: 2 }),
    leaderSales: int('leader_sales').notNull().default(0),
    leaderMarketplace: varchar('leader_marketplace', { length: 40 }),
    createdAt: timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex('uq_trend_snapshot_keyword_date').on(table.keywordId, table.snapshotDate),
    index('idx_trend_snapshots_date_score').on(table.snapshotDate, table.opportunityScore),
  ]
);

export const trendCostProfiles = mysqlTable('trend_cost_profiles', {
  id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
  name: varchar('name', { length: 120 }).notNull().default('Bambu Lab A1 Mini (Padrão)'),
  printerModel: varchar('printer_model', { length: 120 }).notNull().default('Bambu Lab A1 Mini'),
  printerPowerWatts: int('printer_power_watts').notNull().default(150),
  filamentCostPerKg: decimal('filament_cost_per_kg', { precision: 10, scale: 2 })
    .notNull()
    .default('95.00'),
  kwhCost: decimal('kwh_cost', { precision: 10, scale: 4 }).notNull().default('0.9500'),
  packagingCost: decimal('packaging_cost', { precision: 10, scale: 2 }).notNull().default('2.50'),
  taxRegime: taxRegimeEnum.notNull().default('MEI'),
  shopeeCommissionPct: decimal('shopee_commission_pct', { precision: 5, scale: 2 })
    .notNull()
    .default('20.00'),
  shopeeFixedFee: decimal('shopee_fixed_fee', { precision: 10, scale: 2 })
    .notNull()
    .default('4.00'),
  mlCommissionPct: decimal('ml_commission_pct', { precision: 5, scale: 2 })
    .notNull()
    .default('16.50'),
  mlFixedFee: decimal('ml_fixed_fee', { precision: 10, scale: 2 }).notNull().default('6.00'),
  optionalTaxPct: decimal('optional_tax_pct', { precision: 5, scale: 2 }).notNull().default('0.00'),
  isDefault: boolean('is_default').notNull().default(true),
  updatedAt: timestamp('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`).onUpdateNow(),
});

export const watchedProducts = mysqlTable(
  'watched_products',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    marketplace: marketplaceEnum.notNull().default('SHOPEE'),
    productUrl: varchar('product_url', { length: 700 }),
    externalId: varchar('external_id', { length: 120 }),
    currentPrice: decimal('current_price', { precision: 10, scale: 2 }).notNull(),
    currentSales: int('current_sales').notNull().default(0),
    dailySalesVelocity: decimal('daily_sales_velocity', { precision: 10, scale: 2 })
      .notNull()
      .default('0.00'),
    rating: decimal('rating', { precision: 3, scale: 2 }),
    reviewsCount: int('reviews_count').notNull().default(0),
    estimatedWeightGrams: decimal('estimated_weight_grams', { precision: 10, scale: 2 }),
    estimatedPrintMinutes: int('estimated_print_minutes'),
    estimatedNetProfit: decimal('estimated_net_profit', { precision: 10, scale: 2 }),
    estimatedProfitPerHour: decimal('estimated_profit_per_hour', { precision: 10, scale: 2 }),
    active: boolean('active').notNull().default(true),
    lastCheckedAt: timestamp('last_checked_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    createdAt: timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index('idx_watched_products_active').on(table.active)]
);

export const watchedProductSnapshots = mysqlTable(
  'watched_product_snapshots',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    watchedProductId: bigint('watched_product_id', { mode: 'number', unsigned: true }).notNull(),
    snapshotDate: varchar('snapshot_date', { length: 10 }).notNull(),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    salesCount: int('sales_count').notNull().default(0),
    salesDelta: int('sales_delta').notNull().default(0),
    createdAt: timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    foreignKey({
      columns: [table.watchedProductId],
      foreignColumns: [watchedProducts.id],
      name: 'fk_watched_snap_product',
    })
      .onDelete('cascade')
      .onUpdate('cascade'),
    uniqueIndex('uq_watched_snapshot_product_date').on(
      table.watchedProductId,
      table.snapshotDate
    ),
  ]
);

export const seasonalEvents = mysqlTable(
  'seasonal_events',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    eventDate: varchar('event_date', { length: 10 }).notNull(),
    leadTimeDays: int('lead_time_days').notNull().default(21),
    suggestedProducts: json('suggested_products').$type<string[]>().notNull(),
    notes: varchar('notes', { length: 255 }),
    active: boolean('active').notNull().default(true),
  },
  (table) => [index('idx_seasonal_events_date').on(table.eventDate)]
);

export type TrendKeyword = typeof trendKeywords.$inferSelect;
export type NewTrendKeyword = typeof trendKeywords.$inferInsert;
export type TrendMarketSnapshot = typeof trendMarketSnapshots.$inferSelect;
export type TrendCostProfile = typeof trendCostProfiles.$inferSelect;
export type WatchedProduct = typeof watchedProducts.$inferSelect;
export type WatchedProductSnapshot = typeof watchedProductSnapshots.$inferSelect;
export type SeasonalEvent = typeof seasonalEvents.$inferSelect;
