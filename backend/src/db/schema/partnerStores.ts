import { sql } from 'drizzle-orm';
import {
  mysqlTable,
  bigint,
  varchar,
  decimal,
  boolean,
  timestamp,
  index,
} from 'drizzle-orm/mysql-core';

export const partnerStores = mysqlTable(
  'partner_stores',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    name: varchar('name', { length: 160 }).notNull(),
    contactName: varchar('contact_name', { length: 120 }).notNull(),
    whatsappNumber: varchar('whatsapp_number', { length: 30 }).notNull(),
    commissionPercentage: decimal('commission_percentage', { precision: 5, scale: 2 })
      .notNull()
      .default('30.00'),
    address: varchar('address', { length: 255 }).notNull(),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index('idx_partner_stores_active').on(table.active)]
);

export type PartnerStore = typeof partnerStores.$inferSelect;
export type NewPartnerStore = typeof partnerStores.$inferInsert;
