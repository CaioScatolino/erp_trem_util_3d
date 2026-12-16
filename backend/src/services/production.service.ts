import { and, desc, eq, SQL } from 'drizzle-orm';
import { db } from '../config/database';
import {
  filaments,
  ProductionOrder,
  productionOrders,
  products,
  productSupplies,
  supplies,
} from '../db/schema';
import { AppError } from '../utils/appError';

export type ProductionShift = 'MORNING' | 'AFTERNOON' | 'NIGHT';

export interface ListProductionFilter {
  shift?: ProductionShift;
  productId?: number;
}

export interface CreateProductionOrderInput {
  productId: number;
  filamentId: number;
  platesPrinted: number;
  unitsProduced: number;
  totalWeightUsedGrams?: number;
  failedUnits?: number;
  shift: ProductionShift;
}

export interface ProductionOrderWithDetails extends ProductionOrder {
  productSku: string;
  productName: string;
  filamentLabel: string;
}

export class ProductionService {
  public async list(filters: ListProductionFilter = {}): Promise<ProductionOrderWithDetails[]> {
    const conditions: SQL[] = [];
    if (filters.shift) {
      conditions.push(eq(productionOrders.shift, filters.shift));
    }
    if (filters.productId) {
      conditions.push(eq(productionOrders.productId, filters.productId));
    }

    const rows = await db
      .select({
        id: productionOrders.id,
        productId: productionOrders.productId,
        filamentId: productionOrders.filamentId,
        platesPrinted: productionOrders.platesPrinted,
        unitsProduced: productionOrders.unitsProduced,
        totalWeightUsedGrams: productionOrders.totalWeightUsedGrams,
        failedUnits: productionOrders.failedUnits,
        shift: productionOrders.shift,
        totalCost: productionOrders.totalCost,
        createdAt: productionOrders.createdAt,
        productSku: products.sku,
        productName: products.name,
        filamentBrand: filaments.brand,
        filamentMaterial: filaments.material,
        filamentColor: filaments.color,
      })
      .from(productionOrders)
      .innerJoin(products, eq(productionOrders.productId, products.id))
      .innerJoin(filaments, eq(productionOrders.filamentId, filaments.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(productionOrders.createdAt), desc(productionOrders.id))
      .limit(100);

    return rows.map((r) => ({
      id: r.id,
      productId: r.productId,
      filamentId: r.filamentId,
      platesPrinted: r.platesPrinted,
      unitsProduced: r.unitsProduced,
      totalWeightUsedGrams: r.totalWeightUsedGrams,
      failedUnits: r.failedUnits,
      shift: r.shift,
      totalCost: r.totalCost,
      createdAt: r.createdAt,
      productSku: r.productSku,
      productName: r.productName,
      filamentLabel: `${r.filamentBrand} ${r.filamentMaterial} (${r.filamentColor})`,
    }));
  }

  public async create(input: CreateProductionOrderInput): Promise<ProductionOrderWithDetails> {
    const failedUnits = input.failedUnits ?? 0;

    const createdId = await db.transaction(async (tx) => {
      const [product] = await tx
        .select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (!product) {
        throw new AppError('Produto não encontrado', 404, 'PRODUCT_NOT_FOUND');
      }

      const [filament] = await tx
        .select()
        .from(filaments)
        .where(eq(filaments.id, input.filamentId))
        .limit(1);

      if (!filament) {
        throw new AppError('Filamento não encontrado', 404, 'FILAMENT_NOT_FOUND');
      }

      const estimatedWeight =
        Number(product.weightPerUnitGrams) * (input.unitsProduced + failedUnits);
      const totalWeightUsed =
        input.totalWeightUsedGrams !== undefined && input.totalWeightUsedGrams > 0
          ? input.totalWeightUsedGrams
          : estimatedWeight;

      const currentSpoolWeight = Number(filament.currentWeightGrams);
      if (currentSpoolWeight < totalWeightUsed) {
        throw new AppError(
          `Saldo insuficiente no carretel (${currentSpoolWeight.toFixed(2)} g disponíveis para ${totalWeightUsed.toFixed(2)} g necessários)`,
          400,
          'INSUFFICIENT_FILAMENT'
        );
      }

      const nextSpoolWeight = Math.max(0, currentSpoolWeight - totalWeightUsed);
      const nextStatus = nextSpoolWeight <= 0 ? 'EMPTY' : 'ACTIVE';

      await tx
        .update(filaments)
        .set({
          currentWeightGrams: nextSpoolWeight.toFixed(2),
          status: nextStatus,
        })
        .where(eq(filaments.id, filament.id));

      // Deduct linked supplies for good units produced
      const linkedSupplies = await tx
        .select({
          supplyId: productSupplies.supplyId,
          quantityPerUnit: productSupplies.quantityPerUnit,
          supplyName: supplies.name,
          unitCost: supplies.unitCost,
          stockQuantity: supplies.stockQuantity,
        })
        .from(productSupplies)
        .innerJoin(supplies, eq(productSupplies.supplyId, supplies.id))
        .where(eq(productSupplies.productId, product.id));

      let totalSuppliesCost = 0;
      for (const item of linkedSupplies) {
        const qtyNeeded = Math.ceil(Number(item.quantityPerUnit) * input.unitsProduced);
        if (qtyNeeded > 0) {
          if (item.stockQuantity < qtyNeeded) {
            throw new AppError(
              `Estoque insuficiente do insumo "${item.supplyName}" (${item.stockQuantity} un disponíveis para ${qtyNeeded} un necessárias)`,
              400,
              'INSUFFICIENT_SUPPLY'
            );
          }

          await tx
            .update(supplies)
            .set({
              stockQuantity: item.stockQuantity - qtyNeeded,
            })
            .where(eq(supplies.id, item.supplyId));

          totalSuppliesCost += Number(item.unitCost) * Number(item.quantityPerUnit) * input.unitsProduced;
        }
      }

      // Add good units to central stock
      await tx
        .update(products)
        .set({
          centralStockQuantity: product.centralStockQuantity + input.unitsProduced,
        })
        .where(eq(products.id, product.id));

      const filamentCost = totalWeightUsed * Number(filament.costPerGram);
      const laborCost = Number(product.laborAndEnergyCost) * input.unitsProduced;
      const totalCost = filamentCost + totalSuppliesCost + laborCost;

      const [inserted] = await tx
        .insert(productionOrders)
        .values({
          productId: product.id,
          filamentId: filament.id,
          platesPrinted: input.platesPrinted,
          unitsProduced: input.unitsProduced,
          totalWeightUsedGrams: totalWeightUsed.toFixed(2),
          failedUnits,
          shift: input.shift,
          totalCost: totalCost.toFixed(2),
        })
        .$returningId();

      return inserted.id;
    });

    const list = await this.list();
    const created = list.find((o) => o.id === createdId);
    if (!created) {
      throw new AppError('Erro ao recuperar ordem de produção criada', 500, 'ORDER_NOT_FOUND');
    }
    return created;
  }
}

export const productionService = new ProductionService();
