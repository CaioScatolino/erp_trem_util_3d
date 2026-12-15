import { sql } from 'drizzle-orm';
import {
  mysqlTable,
  bigint,
  int,
  decimal,
  mysqlEnum,
  timestamp,
  index,
} from 'drizzle-orm/mysql-core';
import { products } from './products';
import { filaments } from './filaments';

export const productionShiftEnum = mysqlEnum('shift', ['MORNING', 'AFTERNOON', 'NIGHT']);

export const productionOrders = mysqlTable(
  'production_orders',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    filamentId: bigint('filament_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => filaments.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    platesPrinted: int('plates_printed').notNull(),
    unitsProduced: int('units_produced').notNull(),
    totalWeightUsedGrams: decimal('total_weight_used_grams', { precision: 10, scale: 2 }).notNull(),
    failedUnits: int('failed_units').notNull().default(0),
    shift: productionShiftEnum.notNull(),
    totalCost: decimal('total_cost', { precision: 10, scale: 2 }).notNull(),
    createdAt: timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('idx_production_orders_created_at').on(table.createdAt),
    index('idx_production_orders_product_id').on(table.productId),
  ]
);

export type ProductionOrder = typeof productionOrders.$inferSelect;
export type NewProductionOrder = typeof productionOrders.$inferInsert;
