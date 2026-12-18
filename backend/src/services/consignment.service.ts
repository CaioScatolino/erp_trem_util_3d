import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../config/database';
import {
  consignmentInventories,
  ConsignmentSettlement,
  consignmentSettlements,
  PartnerStore,
  partnerStores,
  products,
  SettlementItem,
} from '../db/schema';
import { AppError } from '../utils/appError';
import { parseJsonArray } from '../utils/json';
import { whatsappService } from './whatsapp.service';

export interface CreateStoreInput {
  name: string;
  contactName: string;
  whatsappNumber: string;
  commissionPercentage: number;
  address: string;
  active?: boolean;
}

export interface UpdateStoreInput {
  name?: string;
  contactName?: string;
  whatsappNumber?: string;
  commissionPercentage?: number;
  address?: string;
  active?: boolean;
}

export interface SettlementLineInput {
  productId: number;
  quantity: number;
  unitPrice?: number;
}

export interface CreateSettlementInput {
  storeId: number;
  itemsSold: SettlementLineInput[];
  itemsRestocked: SettlementLineInput[];
  sendWhatsapp?: boolean;
}

export interface StoreInventoryView {
  id: number;
  storeId: number;
  productId: number;
  sku: string;
  productName: string;
  suggestedPrice: string;
  quantityInStore: number;
  centralStockQuantity: number;
  lastUpdatedAt: Date;
}

export interface SettlementWithStore extends ConsignmentSettlement {
  storeName: string;
  whatsappMessagePreview?: string;
}

function roundMoney(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export class ConsignmentService {
  public async listStores(): Promise<PartnerStore[]> {
    return db.select().from(partnerStores).orderBy(asc(partnerStores.name));
  }

  public async getStoreById(id: number): Promise<PartnerStore> {
    const [store] = await db
      .select()
      .from(partnerStores)
      .where(eq(partnerStores.id, id))
      .limit(1);

    if (!store) {
      throw new AppError('Loja parceira não encontrada', 404, 'STORE_NOT_FOUND');
    }

    return store;
  }

  public async createStore(input: CreateStoreInput): Promise<PartnerStore> {
    const [inserted] = await db
      .insert(partnerStores)
      .values({
        name: input.name.trim(),
        contactName: input.contactName.trim(),
        whatsappNumber: input.whatsappNumber.trim(),
        commissionPercentage: input.commissionPercentage.toFixed(2),
        address: input.address.trim(),
        active: input.active ?? true,
      })
      .$returningId();

    return this.getStoreById(inserted.id);
  }

  public async updateStore(id: number, input: UpdateStoreInput): Promise<PartnerStore> {
    await this.getStoreById(id);

    await db
      .update(partnerStores)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.contactName !== undefined ? { contactName: input.contactName.trim() } : {}),
        ...(input.whatsappNumber !== undefined
          ? { whatsappNumber: input.whatsappNumber.trim() }
          : {}),
        ...(input.commissionPercentage !== undefined
          ? { commissionPercentage: input.commissionPercentage.toFixed(2) }
          : {}),
        ...(input.address !== undefined ? { address: input.address.trim() } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
      })
      .where(eq(partnerStores.id, id));

    return this.getStoreById(id);
  }

  public async getStoreInventory(storeId: number): Promise<StoreInventoryView[]> {
    await this.getStoreById(storeId);

    const rows = await db
      .select({
        id: consignmentInventories.id,
        storeId: consignmentInventories.storeId,
        productId: consignmentInventories.productId,
        quantityInStore: consignmentInventories.quantityInStore,
        lastUpdatedAt: consignmentInventories.lastUpdatedAt,
        sku: products.sku,
        productName: products.name,
        suggestedPrice: products.suggestedPrice,
        centralStockQuantity: products.centralStockQuantity,
      })
      .from(consignmentInventories)
      .innerJoin(products, eq(consignmentInventories.productId, products.id))
      .where(eq(consignmentInventories.storeId, storeId))
      .orderBy(asc(products.name));

    return rows;
  }

  public async listSettlements(storeId?: number): Promise<SettlementWithStore[]> {
    const rows = await db
      .select({
        id: consignmentSettlements.id,
        storeId: consignmentSettlements.storeId,
        itemsSoldJson: consignmentSettlements.itemsSoldJson,
        itemsRestockedJson: consignmentSettlements.itemsRestockedJson,
        totalGrossValue: consignmentSettlements.totalGrossValue,
        storeCommissionValue: consignmentSettlements.storeCommissionValue,
        netReceivableValue: consignmentSettlements.netReceivableValue,
        paymentStatus: consignmentSettlements.paymentStatus,
        whatsappSent: consignmentSettlements.whatsappSent,
        createdAt: consignmentSettlements.createdAt,
        storeName: partnerStores.name,
      })
      .from(consignmentSettlements)
      .innerJoin(partnerStores, eq(consignmentSettlements.storeId, partnerStores.id))
      .where(storeId ? eq(consignmentSettlements.storeId, storeId) : undefined)
      .orderBy(desc(consignmentSettlements.createdAt), desc(consignmentSettlements.id))
      .limit(100);

    return rows.map((row) => ({
      ...row,
      itemsSoldJson: parseJsonArray<SettlementItem>(row.itemsSoldJson),
      itemsRestockedJson: parseJsonArray<SettlementItem>(row.itemsRestockedJson),
    }));
  }

  public async createSettlement(input: CreateSettlementInput): Promise<SettlementWithStore> {
    if (input.itemsSold.length === 0 && input.itemsRestocked.length === 0) {
      throw new AppError(
        'Informe ao menos um item vendido ou um item reposto',
        400,
        'EMPTY_SETTLEMENT'
      );
    }

    const result = await db.transaction(async (tx) => {
      const [store] = await tx
        .select()
        .from(partnerStores)
        .where(eq(partnerStores.id, input.storeId))
        .limit(1);

      if (!store) {
        throw new AppError('Loja parceira não encontrada', 404, 'STORE_NOT_FOUND');
      }

      const productIds = [
        ...new Set([
          ...input.itemsSold.map((i) => i.productId),
          ...input.itemsRestocked.map((i) => i.productId),
        ]),
      ];

      const productRows = await tx
        .select()
        .from(products)
        .where(inArray(products.id, productIds));

      const productMap = new Map(productRows.map((p) => [p.id, p]));

      for (const pid of productIds) {
        if (!productMap.has(pid)) {
          throw new AppError(`Produto #${pid} não encontrado`, 404, 'PRODUCT_NOT_FOUND');
        }
      }

      const soldItems: SettlementItem[] = [];
      let totalGrossValue = 0;

      // 1. Process sold items (decrement store inventory)
      for (const line of input.itemsSold) {
        const product = productMap.get(line.productId)!;
        const [inv] = await tx
          .select()
          .from(consignmentInventories)
          .where(
            and(
              eq(consignmentInventories.storeId, store.id),
              eq(consignmentInventories.productId, product.id)
            )
          )
          .limit(1);

        const currentQty = inv?.quantityInStore ?? 0;
        if (currentQty < line.quantity) {
          throw new AppError(
            `Saldo insuficiente na loja para "${product.name}" (${currentQty} un disponíveis, ${line.quantity} informadas)`,
            400,
            'INSUFFICIENT_STORE_STOCK'
          );
        }

        await tx
          .update(consignmentInventories)
          .set({ quantityInStore: currentQty - line.quantity })
          .where(eq(consignmentInventories.id, inv!.id));

        const unitPrice = line.unitPrice ?? Number(product.suggestedPrice);
        const subtotal = roundMoney(unitPrice * line.quantity);
        totalGrossValue = roundMoney(totalGrossValue + subtotal);

        soldItems.push({
          productId: product.id,
          sku: product.sku,
          name: product.name,
          quantity: line.quantity,
          unitPrice,
          subtotal,
        });
      }

      // 2. Process restocked items (decrement central stock, increment store inventory)
      const restockedItems: SettlementItem[] = [];
      for (const line of input.itemsRestocked) {
        const product = productMap.get(line.productId)!;

        // Re-read fresh central stock inside tx in case same product appears
        const [freshProduct] = await tx
          .select()
          .from(products)
          .where(eq(products.id, product.id))
          .limit(1);

        if (freshProduct.centralStockQuantity < line.quantity) {
          throw new AppError(
            `Estoque central insuficiente para "${product.name}" (${freshProduct.centralStockQuantity} un disponíveis, ${line.quantity} solicitadas)`,
            400,
            'INSUFFICIENT_CENTRAL_STOCK'
          );
        }

        await tx
          .update(products)
          .set({
            centralStockQuantity: freshProduct.centralStockQuantity - line.quantity,
          })
          .where(eq(products.id, product.id));

        const [inv] = await tx
          .select()
          .from(consignmentInventories)
          .where(
            and(
              eq(consignmentInventories.storeId, store.id),
              eq(consignmentInventories.productId, product.id)
            )
          )
          .limit(1);

        if (inv) {
          await tx
            .update(consignmentInventories)
            .set({ quantityInStore: inv.quantityInStore + line.quantity })
            .where(eq(consignmentInventories.id, inv.id));
        } else {
          await tx.insert(consignmentInventories).values({
            storeId: store.id,
            productId: product.id,
            quantityInStore: line.quantity,
          });
        }

        const unitPrice = Number(product.suggestedPrice);
        restockedItems.push({
          productId: product.id,
          sku: product.sku,
          name: product.name,
          quantity: line.quantity,
          unitPrice,
          subtotal: roundMoney(unitPrice * line.quantity),
        });
      }

      const commissionPct = Number(store.commissionPercentage);
      const storeCommissionValue = roundMoney(totalGrossValue * (commissionPct / 100));
      const netReceivableValue = roundMoney(totalGrossValue - storeCommissionValue);

      const [inserted] = await tx
        .insert(consignmentSettlements)
        .values({
          storeId: store.id,
          itemsSoldJson: soldItems,
          itemsRestockedJson: restockedItems,
          totalGrossValue: totalGrossValue.toFixed(2),
          storeCommissionValue: storeCommissionValue.toFixed(2),
          netReceivableValue: netReceivableValue.toFixed(2),
          paymentStatus: netReceivableValue === 0 ? 'PAID' : 'PENDING',
          whatsappSent: false,
        })
        .$returningId();

      return {
        settlementId: inserted.id,
        store,
        soldItems,
        restockedItems,
        totalGrossValue,
        storeCommissionValue,
        netReceivableValue,
      };
    });

    let whatsappMessagePreview: string | undefined;
    if (input.sendWhatsapp) {
      const waResult = await whatsappService.sendSettlementSummary({
        storeName: result.store.name,
        contactName: result.store.contactName,
        whatsappNumber: result.store.whatsappNumber,
        commissionPercentage: Number(result.store.commissionPercentage),
        itemsSold: result.soldItems,
        itemsRestocked: result.restockedItems,
        totalGrossValue: result.totalGrossValue,
        storeCommissionValue: result.storeCommissionValue,
        netReceivableValue: result.netReceivableValue,
      });

      whatsappMessagePreview = waResult.message;
      if (waResult.sent) {
        await db
          .update(consignmentSettlements)
          .set({ whatsappSent: true })
          .where(eq(consignmentSettlements.id, result.settlementId));
      }
    }

    const settlements = await this.listSettlements(result.store.id);
    const created = settlements.find((s) => s.id === result.settlementId);
    if (!created) {
      throw new AppError('Erro ao recuperar acerto criado', 500, 'SETTLEMENT_NOT_FOUND');
    }

    return {
      ...created,
      whatsappMessagePreview,
    };
  }

  public async markSettlementPaid(id: number): Promise<SettlementWithStore> {
    const [existing] = await db
      .select()
      .from(consignmentSettlements)
      .where(eq(consignmentSettlements.id, id))
      .limit(1);

    if (!existing) {
      throw new AppError('Acerto não encontrado', 404, 'SETTLEMENT_NOT_FOUND');
    }

    await db
      .update(consignmentSettlements)
      .set({ paymentStatus: 'PAID' })
      .where(eq(consignmentSettlements.id, id));

    const settlements = await this.listSettlements();
    return settlements.find((s) => s.id === id)!;
  }
}

export const consignmentService = new ConsignmentService();
