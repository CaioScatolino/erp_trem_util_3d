import { sql } from 'drizzle-orm';
import {
  mysqlTable,
  bigint,
  varchar,
  decimal,
  int,
  timestamp,
} from 'drizzle-orm/mysql-core';

export const supplies = mysqlTable('supplies', {
  id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
  name: varchar('name', { length: 160 }).notNull(),
  unitCost: decimal('unit_cost', { precision: 10, scale: 4 }).notNull(),
  stockQuantity: int('stock_quantity').notNull().default(0),
  minStockAlert: int('min_stock_alert').notNull().default(10),
  createdAt: timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export type Supply = typeof supplies.$inferSelect;
export type NewSupply = typeof supplies.$inferInsert;
