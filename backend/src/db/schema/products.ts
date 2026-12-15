import { sql } from 'drizzle-orm';
import {
  mysqlTable,
  bigint,
  varchar,
  text,
  decimal,
  int,
  boolean,
  timestamp,
  uniqueIndex,
  index,
} from 'drizzle-orm/mysql-core';

export const products = mysqlTable(
  'products',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    sku: varchar('sku', { length: 64 }).notNull(),
    name: varchar('name', { length: 180 }).notNull(),
    description: text('description'),
    defaultMaterial: varchar('default_material', { length: 50 }).notNull().default('PLA'),
    weightPerUnitGrams: decimal('weight_per_unit_grams', { precision: 10, scale: 2 }).notNull(),
    printTimeSeconds: int('print_time_seconds').notNull().default(0),
    unitsPerPlate: int('units_per_plate').notNull().default(1),
    platePreviewUrl: varchar('plate_preview_url', { length: 512 }),
    laborAndEnergyCost: decimal('labor_and_energy_cost', { precision: 10, scale: 2 })
      .notNull()
      .default('0.00'),
    suggestedPrice: decimal('suggested_price', { precision: 10, scale: 2 }).notNull(),
    centralStockQuantity: int('central_stock_quantity').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`).onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_products_sku').on(table.sku),
    index('idx_products_active').on(table.active),
  ]
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
