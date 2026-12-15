import {
  mysqlTable,
  bigint,
  decimal,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { products } from './products';
import { supplies } from './supplies';

export const productSupplies = mysqlTable(
  'product_supplies',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    supplyId: bigint('supply_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => supplies.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    quantityPerUnit: decimal('quantity_per_unit', { precision: 10, scale: 2 })
      .notNull()
      .default('1.00'),
  },
  (table) => [
    uniqueIndex('uq_product_supply').on(table.productId, table.supplyId),
  ]
);

export type ProductSupply = typeof productSupplies.$inferSelect;
export type NewProductSupply = typeof productSupplies.$inferInsert;
