import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../../config/database';
import {
  WatchedProduct,
  watchedProducts,
  WatchedProductSnapshot,
  watchedProductSnapshots,
} from '../../db/schema';
import { AppError } from '../../utils/appError';
import { formatIsoDate, MercadoLivreProvider } from './marketplaceCollector.service';

export interface CreateWatchedProductInput {
  title: string;
  marketplace: 'SHOPEE' | 'MERCADO_LIVRE' | 'OTHER';
  productUrl?: string | null;
  externalId?: string | null;
  currentPrice: number;
  currentSales: number;
  rating?: number | null;
  reviewsCount?: number;
  estimatedWeightGrams?: number | null;
  estimatedPrintMinutes?: number | null;
  estimatedNetProfit?: number | null;
  estimatedProfitPerHour?: number | null;
}

export interface WatchedProductWithSnapshots extends WatchedProduct {
  snapshots: WatchedProductSnapshot[];
}

export class WatchedProductsService {
  private readonly mlProvider = new MercadoLivreProvider();

  public async list(): Promise<WatchedProductWithSnapshots[]> {
    const items = await db
      .select()
      .from(watchedProducts)
      .where(eq(watchedProducts.active, true))
      .orderBy(desc(watchedProducts.createdAt));

    if (items.length === 0) return [];

    const ids = items.map((i) => i.id);
    const snapshots = await db
      .select()
      .from(watchedProductSnapshots)
      .where(inArray(watchedProductSnapshots.watchedProductId, ids))
      .orderBy(desc(watchedProductSnapshots.snapshotDate));

    const byProduct = new Map<number, WatchedProductSnapshot[]>();
    for (const snap of snapshots) {
      const list = byProduct.get(snap.watchedProductId) ?? [];
      if (list.length < 14) {
        list.push(snap);
      }
      byProduct.set(snap.watchedProductId, list);
    }

    return items.map((item) => ({
      ...item,
      snapshots: byProduct.get(item.id) ?? [],
    }));
  }

  public async create(input: CreateWatchedProductInput): Promise<WatchedProductWithSnapshots> {
    const todayStr = formatIsoDate(new Date());

    const createdId = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(watchedProducts)
        .values({
          title: input.title.trim().slice(0, 255),
          marketplace: input.marketplace,
          productUrl: input.productUrl ?? null,
          externalId: input.externalId ?? null,
          currentPrice: input.currentPrice.toFixed(2),
          currentSales: input.currentSales,
          dailySalesVelocity: '0.00',
          rating: input.rating !== undefined && input.rating !== null ? input.rating.toFixed(2) : null,
          reviewsCount: input.reviewsCount ?? 0,
          estimatedWeightGrams:
            input.estimatedWeightGrams !== undefined && input.estimatedWeightGrams !== null
              ? input.estimatedWeightGrams.toFixed(2)
              : null,
          estimatedPrintMinutes: input.estimatedPrintMinutes ?? null,
          estimatedNetProfit:
            input.estimatedNetProfit !== undefined && input.estimatedNetProfit !== null
              ? input.estimatedNetProfit.toFixed(2)
              : null,
          estimatedProfitPerHour:
            input.estimatedProfitPerHour !== undefined && input.estimatedProfitPerHour !== null
              ? input.estimatedProfitPerHour.toFixed(2)
              : null,
          active: true,
        })
        .$returningId();

      await tx.insert(watchedProductSnapshots).values({
        watchedProductId: inserted.id,
        snapshotDate: todayStr,
        price: input.currentPrice.toFixed(2),
        salesCount: input.currentSales,
        salesDelta: 0,
      });

      return inserted.id;
    });

    const all = await this.list();
    return all.find((item) => item.id === createdId)!;
  }

  public async recordSnapshot(
    id: number,
    input: { price?: number; salesCount: number }
  ): Promise<WatchedProductWithSnapshots> {
    const [existing] = await db
      .select()
      .from(watchedProducts)
      .where(eq(watchedProducts.id, id))
      .limit(1);

    if (!existing) {
      throw new AppError('Produto acompanhado não encontrado', 404, 'WATCHED_NOT_FOUND');
    }

    const todayStr = formatIsoDate(new Date());
    const nextPrice = input.price ?? Number(existing.currentPrice);
    const salesDelta = Math.max(0, input.salesCount - existing.currentSales);

    await db.transaction(async (tx) => {
      const [todaySnap] = await tx
        .select()
        .from(watchedProductSnapshots)
        .where(
          and(
            eq(watchedProductSnapshots.watchedProductId, id),
            eq(watchedProductSnapshots.snapshotDate, todayStr)
          )
        )
        .limit(1);

      if (todaySnap) {
        await tx
          .update(watchedProductSnapshots)
          .set({
            price: nextPrice.toFixed(2),
            salesCount: input.salesCount,
            salesDelta: todaySnap.salesDelta + salesDelta,
          })
          .where(eq(watchedProductSnapshots.id, todaySnap.id));
      } else {
        await tx.insert(watchedProductSnapshots).values({
          watchedProductId: id,
          snapshotDate: todayStr,
          price: nextPrice.toFixed(2),
          salesCount: input.salesCount,
          salesDelta,
        });
      }

      const recentSnaps = await tx
        .select()
        .from(watchedProductSnapshots)
        .where(eq(watchedProductSnapshots.watchedProductId, id))
        .orderBy(desc(watchedProductSnapshots.snapshotDate))
        .limit(7);

      const nonZeroDays = recentSnaps.slice(0, -1);
      const velocity =
        nonZeroDays.length > 0
          ? nonZeroDays.reduce((s, x) => s + x.salesDelta, 0) / nonZeroDays.length
          : salesDelta;

      await tx
        .update(watchedProducts)
        .set({
          currentPrice: nextPrice.toFixed(2),
          currentSales: input.salesCount,
          dailySalesVelocity: velocity.toFixed(2),
          lastCheckedAt: new Date(),
        })
        .where(eq(watchedProducts.id, id));
    });

    const all = await this.list();
    return all.find((item) => item.id === id)!;
  }

  public async refreshAllDaily(): Promise<number> {
    const items = await db
      .select()
      .from(watchedProducts)
      .where(eq(watchedProducts.active, true));

    let updated = 0;
    for (const item of items) {
      if (item.marketplace === 'MERCADO_LIVRE' && item.externalId) {
        try {
          const res = await fetch(`https://api.mercadolibre.com/items/${item.externalId}`, {
            signal: AbortSignal.timeout(5000),
          });
          if (res.ok) {
            const data = (await res.json()) as { price?: number; sold_quantity?: number };
            if (typeof data.sold_quantity === 'number') {
              await this.recordSnapshot(item.id, {
                price: typeof data.price === 'number' ? data.price : undefined,
                salesCount: data.sold_quantity,
              });
              updated += 1;
            }
          }
        } catch {
          // Skip transient network error
        }
      } else {
        // Check by title fallback in ML if desired or keep manual tracking
        void this.mlProvider;
      }
    }

    return updated;
  }

  public async remove(id: number): Promise<void> {
    const [existing] = await db
      .select()
      .from(watchedProducts)
      .where(eq(watchedProducts.id, id))
      .limit(1);

    if (!existing) {
      throw new AppError('Produto acompanhado não encontrado', 404, 'WATCHED_NOT_FOUND');
    }

    await db.delete(watchedProducts).where(eq(watchedProducts.id, id));
  }
}

export const watchedProductsService = new WatchedProductsService();
