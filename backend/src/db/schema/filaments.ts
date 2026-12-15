import { sql } from 'drizzle-orm';
import {
  mysqlTable,
  bigint,
  varchar,
  decimal,
  mysqlEnum,
  timestamp,
  index,
} from 'drizzle-orm/mysql-core';

export const filamentStatusEnum = mysqlEnum('status', ['ACTIVE', 'EMPTY']);

export const filaments = mysqlTable(
  'filaments',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    brand: varchar('brand', { length: 120 }).notNull(),
    material: varchar('material', { length: 50 }).notNull(),
    color: varchar('color', { length: 80 }).notNull(),
    initialWeightGrams: decimal('initial_weight_grams', { precision: 10, scale: 2 }).notNull(),
    currentWeightGrams: decimal('current_weight_grams', { precision: 10, scale: 2 }).notNull(),
    pricePaid: decimal('price_paid', { precision: 10, scale: 2 }).notNull(),
    costPerGram: decimal('cost_per_gram', { precision: 10, scale: 4 }).notNull(),
    status: filamentStatusEnum.notNull().default('ACTIVE'),
    createdAt: timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('idx_filaments_status').on(table.status),
    index('idx_filaments_material').on(table.material),
  ]
);

export type Filament = typeof filaments.$inferSelect;
export type NewFilament = typeof filaments.$inferInsert;
