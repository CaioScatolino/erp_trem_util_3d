import { relations } from 'drizzle-orm';
import { filaments } from './filaments';
import { supplies } from './supplies';
import { products } from './products';
import { productSupplies } from './productSupplies';
import { productionOrders } from './productionOrders';
import { partnerStores } from './partnerStores';
import { consignmentInventories } from './consignmentInventories';
import { consignmentSettlements } from './consignmentSettlements';
import {
  trendKeywords,
  trendMarketSnapshots,
  watchedProducts,
  watchedProductSnapshots,
} from './trends';

export const filamentsRelations = relations(filaments, ({ many }) => ({
  productionOrders: many(productionOrders),
}));

export const suppliesRelations = relations(supplies, ({ many }) => ({
  productSupplies: many(productSupplies),
}));

export const productsRelations = relations(products, ({ many }) => ({
  productSupplies: many(productSupplies),
  productionOrders: many(productionOrders),
  consignmentInventories: many(consignmentInventories),
}));

export const productSuppliesRelations = relations(productSupplies, ({ one }) => ({
  product: one(products, {
    fields: [productSupplies.productId],
    references: [products.id],
  }),
  supply: one(supplies, {
    fields: [productSupplies.supplyId],
    references: [supplies.id],
  }),
}));

export const productionOrdersRelations = relations(productionOrders, ({ one }) => ({
  product: one(products, {
    fields: [productionOrders.productId],
    references: [products.id],
  }),
  filament: one(filaments, {
    fields: [productionOrders.filamentId],
    references: [filaments.id],
  }),
}));

export const partnerStoresRelations = relations(partnerStores, ({ many }) => ({
  consignmentInventories: many(consignmentInventories),
  consignmentSettlements: many(consignmentSettlements),
}));

export const consignmentInventoriesRelations = relations(consignmentInventories, ({ one }) => ({
  store: one(partnerStores, {
    fields: [consignmentInventories.storeId],
    references: [partnerStores.id],
  }),
  product: one(products, {
    fields: [consignmentInventories.productId],
    references: [products.id],
  }),
}));

export const consignmentSettlementsRelations = relations(consignmentSettlements, ({ one }) => ({
  store: one(partnerStores, {
    fields: [consignmentSettlements.storeId],
    references: [partnerStores.id],
  }),
}));

export const trendKeywordsRelations = relations(trendKeywords, ({ many }) => ({
  snapshots: many(trendMarketSnapshots),
}));

export const trendMarketSnapshotsRelations = relations(trendMarketSnapshots, ({ one }) => ({
  keyword: one(trendKeywords, {
    fields: [trendMarketSnapshots.keywordId],
    references: [trendKeywords.id],
  }),
}));

export const watchedProductsRelations = relations(watchedProducts, ({ many }) => ({
  snapshots: many(watchedProductSnapshots),
}));

export const watchedProductSnapshotsRelations = relations(watchedProductSnapshots, ({ one }) => ({
  watchedProduct: one(watchedProducts, {
    fields: [watchedProductSnapshots.watchedProductId],
    references: [watchedProducts.id],
  }),
}));
