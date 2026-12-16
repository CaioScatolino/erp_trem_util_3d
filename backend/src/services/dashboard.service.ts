import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../config/database';
import { getRedisClient } from '../config/redis';
import {
  consignmentInventories,
  consignmentSettlements,
  filaments,
  partnerStores,
  productionOrders,
  products,
  supplies,
} from '../db/schema';

export interface DashboardSummary {
  filaments: {
    activeSpools: number;
    totalAvailableGrams: number;
    avgCostPerKg: number;
  };
  supplies: {
    totalItems: number;
    lowStockCount: number;
    lowStockItems: Array<{
      id: number;
      name: string;
      stockQuantity: number;
      minStockAlert: number;
    }>;
  };
  catalog: {
    activeProducts: number;
    totalCentralUnits: number;
    estimatedCentralStockValue: number;
  };
  production: {
    totalOrders: number;
    totalUnitsProduced: number;
    totalFailedUnits: number;
    totalProductionCost: number;
  };
  consignment: {
    activeStores: number;
    totalUnitsInStores: number;
    pendingReceivables: number;
    paidReceivables: number;
  };
  cached: boolean;
}

const DASHBOARD_CACHE_KEY = 'trem_util_3d:dashboard:summary';
const CACHE_TTL_SECONDS = 30;

export class DashboardService {
  public async getSummary(): Promise<DashboardSummary> {
    const redis = getRedisClient();
    if (redis && redis.status === 'ready') {
      try {
        const cached = await redis.get(DASHBOARD_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as DashboardSummary;
          return { ...parsed, cached: true };
        }
      } catch {
        // Fallback to DB query
      }
    }

    const [activeFilaments, allSupplies, activeProducts, prodStats, storeCount, invStats, settlementStats] =
      await Promise.all([
        db.select().from(filaments).where(eq(filaments.status, 'ACTIVE')),
        db.select().from(supplies),
        db.select().from(products).where(eq(products.active, true)),
        db
          .select({
            totalOrders: sql<number>`COUNT(*)`,
            totalUnitsProduced: sql<number>`COALESCE(SUM(${productionOrders.unitsProduced}), 0)`,
            totalFailedUnits: sql<number>`COALESCE(SUM(${productionOrders.failedUnits}), 0)`,
            totalProductionCost: sql<number>`COALESCE(SUM(${productionOrders.totalCost}), 0)`,
          })
          .from(productionOrders),
        db
          .select({ count: sql<number>`COUNT(*)` })
          .from(partnerStores)
          .where(eq(partnerStores.active, true)),
        db
          .select({
            totalUnitsInStores: sql<number>`COALESCE(SUM(${consignmentInventories.quantityInStore}), 0)`,
          })
          .from(consignmentInventories),
        db
          .select({
            paymentStatus: consignmentSettlements.paymentStatus,
            totalNet: sql<number>`COALESCE(SUM(${consignmentSettlements.netReceivableValue}), 0)`,
          })
          .from(consignmentSettlements)
          .groupBy(consignmentSettlements.paymentStatus),
      ]);

    const totalAvailableGrams = activeFilaments.reduce(
      (sum, f) => sum + Number(f.currentWeightGrams),
      0
    );
    const avgCostPerKg =
      activeFilaments.length > 0
        ? (activeFilaments.reduce((sum, f) => sum + Number(f.costPerGram), 0) /
            activeFilaments.length) *
          1000
        : 0;

    const lowStockItems = allSupplies
      .filter((s) => s.stockQuantity <= s.minStockAlert)
      .map((s) => ({
        id: s.id,
        name: s.name,
        stockQuantity: s.stockQuantity,
        minStockAlert: s.minStockAlert,
      }));

    const totalCentralUnits = activeProducts.reduce(
      (sum, p) => sum + p.centralStockQuantity,
      0
    );
    const estimatedCentralStockValue = activeProducts.reduce(
      (sum, p) => sum + p.centralStockQuantity * Number(p.suggestedPrice),
      0
    );

    const pendingRow = settlementStats.find((s) => s.paymentStatus === 'PENDING');
    const paidRow = settlementStats.find((s) => s.paymentStatus === 'PAID');

    const summary: DashboardSummary = {
      filaments: {
        activeSpools: activeFilaments.length,
        totalAvailableGrams: Math.round(totalAvailableGrams * 100) / 100,
        avgCostPerKg: Math.round(avgCostPerKg * 100) / 100,
      },
      supplies: {
        totalItems: allSupplies.length,
        lowStockCount: lowStockItems.length,
        lowStockItems,
      },
      catalog: {
        activeProducts: activeProducts.length,
        totalCentralUnits,
        estimatedCentralStockValue: Math.round(estimatedCentralStockValue * 100) / 100,
      },
      production: {
        totalOrders: Number(prodStats[0]?.totalOrders ?? 0),
        totalUnitsProduced: Number(prodStats[0]?.totalUnitsProduced ?? 0),
        totalFailedUnits: Number(prodStats[0]?.totalFailedUnits ?? 0),
        totalProductionCost: Math.round(Number(prodStats[0]?.totalProductionCost ?? 0) * 100) / 100,
      },
      consignment: {
        activeStores: Number(storeCount[0]?.count ?? 0),
        totalUnitsInStores: Number(invStats[0]?.totalUnitsInStores ?? 0),
        pendingReceivables: Math.round(Number(pendingRow?.totalNet ?? 0) * 100) / 100,
        paidReceivables: Math.round(Number(paidRow?.totalNet ?? 0) * 100) / 100,
      },
      cached: false,
    };

    if (redis && redis.status === 'ready') {
      try {
        await redis.set(DASHBOARD_CACHE_KEY, JSON.stringify(summary), 'EX', CACHE_TTL_SECONDS);
      } catch {
        // Ignore cache write errors
      }
    }

    return summary;
  }

  public async getRecentActivity() {
    const [recentProduction, recentSettlements] = await Promise.all([
      db
        .select({
          id: productionOrders.id,
          shift: productionOrders.shift,
          unitsProduced: productionOrders.unitsProduced,
          totalCost: productionOrders.totalCost,
          createdAt: productionOrders.createdAt,
          productName: products.name,
          productSku: products.sku,
        })
        .from(productionOrders)
        .innerJoin(products, eq(productionOrders.productId, products.id))
        .orderBy(desc(productionOrders.createdAt))
        .limit(5),
      db
        .select({
          id: consignmentSettlements.id,
          netReceivableValue: consignmentSettlements.netReceivableValue,
          paymentStatus: consignmentSettlements.paymentStatus,
          createdAt: consignmentSettlements.createdAt,
          storeName: partnerStores.name,
        })
        .from(consignmentSettlements)
        .innerJoin(partnerStores, eq(consignmentSettlements.storeId, partnerStores.id))
        .orderBy(desc(consignmentSettlements.createdAt))
        .limit(5),
    ]);

    return {
      recentProduction,
      recentSettlements,
    };
  }
}

export const dashboardService = new DashboardService();
