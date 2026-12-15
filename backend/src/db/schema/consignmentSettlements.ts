import { sql } from 'drizzle-orm';
import {
  mysqlTable,
  bigint,
  json,
  decimal,
  mysqlEnum,
  boolean,
  timestamp,
  index,
} from 'drizzle-orm/mysql-core';
import { partnerStores } from './partnerStores';

export interface SettlementItem {
  productId: number;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export const paymentStatusEnum = mysqlEnum('payment_status', ['PENDING', 'PAID']);

export const consignmentSettlements = mysqlTable(
  'consignment_settlements',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    storeId: bigint('store_id', { mode: 'number', unsigned: true })
      .notNull()
      .references(() => partnerStores.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    itemsSoldJson: json('items_sold_json').$type<SettlementItem[]>().notNull(),
    itemsRestockedJson: json('items_restocked_json').$type<SettlementItem[]>().notNull(),
    totalGrossValue: decimal('total_gross_value', { precision: 10, scale: 2 }).notNull(),
    storeCommissionValue: decimal('store_commission_value', { precision: 10, scale: 2 }).notNull(),
    netReceivableValue: decimal('net_receivable_value', { precision: 10, scale: 2 }).notNull(),
    paymentStatus: paymentStatusEnum.notNull().default('PENDING'),
    whatsappSent: boolean('whatsapp_sent').notNull().default(false),
    createdAt: timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('idx_settlements_store_id').on(table.storeId),
    index('idx_settlements_status').on(table.paymentStatus),
  ]
);

export type ConsignmentSettlement = typeof consignmentSettlements.$inferSelect;
export type NewConsignmentSettlement = typeof consignmentSettlements.$inferInsert;
