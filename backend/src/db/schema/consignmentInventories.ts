import { sql } from 'drizzle-orm';
import {
  mysqlTable,
  bigint,
  int,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { partnerStores } from './partnerStores';
import { products } from './products';

export const consignmentInventories = mysqlTable(
  'consignment_inventories',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    storeId: bigint('store_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => partnerStores.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    productId: bigint('product_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => products.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    quantityInStore: int('quantity_in_store').notNull().default(0),
    lastUpdatedAt: timestamp('last_updated_at').notNull().default(sql`CURRENT_TIMESTAMP`).onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_consignment_store_product').on(table.storeId, table.productId),
  ]
);

export type ConsignmentInventory = typeof consignmentInventories.$inferSelect;
export type NewConsignmentInventory = typeof consignmentInventories.$inferInsert;
