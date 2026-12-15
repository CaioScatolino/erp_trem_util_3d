import { and, desc, eq, inArray, like, or, SQL } from 'drizzle-orm';
import { db } from '../config/database';
import {
  Product,
  products,
  productSupplies,
  supplies,
} from '../db/schema';
import { AppError } from '../utils/appError';
import { threeMfParserService } from './threeMfParser.service';

export interface ProductSupplyLinkInput {
  supplyId: number;
  quantityPerUnit: number;
}

export interface ProductSupplyDetail {
  id: number;
  supplyId: number;
  name: string;
  unitCost: string;
  quantityPerUnit: string;
}

export interface ProductWithSupplies extends Product {
  supplies: ProductSupplyDetail[];
  estimatedSuppliesCost: number;
}

export interface ListProductsFilter {
  q?: string;
  active?: boolean;
  material?: string;
}

export interface CreateProductInput {
  sku: string;
  name: string;
  description?: string | null;
  defaultMaterial?: string;
  weightPerUnitGrams?: number;
  printTimeSeconds?: number;
  unitsPerPlate?: number;
  platePreviewUrl?: string | null;
  laborAndEnergyCost?: number;
  suggestedPrice: number;
  centralStockQuantity?: number;
  active?: boolean;
  supplies?: ProductSupplyLinkInput[];
  threeMfBuffer?: Buffer;
  filamentCostPerGram?: number;
}

export interface UpdateProductInput {
  sku?: string;
  name?: string;
  description?: string | null;
  defaultMaterial?: string;
  weightPerUnitGrams?: number;
  printTimeSeconds?: number;
  unitsPerPlate?: number;
  platePreviewUrl?: string | null;
  laborAndEnergyCost?: number;
  suggestedPrice?: number;
  centralStockQuantity?: number;
  active?: boolean;
  supplies?: ProductSupplyLinkInput[];
  threeMfBuffer?: Buffer;
}

function formatDecimal(value: number, scale = 2): string {
  return value.toFixed(scale);
}

export class ProductsService {
  public async list(filters: ListProductsFilter = {}): Promise<ProductWithSupplies[]> {
    const conditions: SQL[] = [];

    if (filters.active !== undefined) {
      conditions.push(eq(products.active, filters.active));
    }
    if (filters.material) {
      conditions.push(eq(products.defaultMaterial, filters.material.toUpperCase()));
    }
    if (filters.q) {
      const pattern = `%${filters.q.trim()}%`;
      conditions.push(or(like(products.name, pattern), like(products.sku, pattern))!);
    }

    const rows = await db
      .select()
      .from(products)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(products.createdAt), desc(products.id));

    return this.attachSupplies(rows);
  }

  public async getById(id: number): Promise<ProductWithSupplies> {
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1);

    if (!product) {
      throw new AppError('Produto não encontrado', 404, 'PRODUCT_NOT_FOUND');
    }

    const [enriched] = await this.attachSupplies([product]);
    return enriched;
  }

  public async create(input: CreateProductInput): Promise<ProductWithSupplies> {
    const unitsPerPlate = input.unitsPerPlate ?? 1;
    let parsedWeightPerUnit = input.weightPerUnitGrams;
    let parsedPrintTime = input.printTimeSeconds;
    let parsedMaterial = input.defaultMaterial;
    let parsedPreviewUrl = input.platePreviewUrl ?? null;

    if (input.threeMfBuffer) {
      const parsed = await threeMfParserService.parseBuffer(input.threeMfBuffer, {
        unitsPerPlate,
        filamentCostPerGram: input.filamentCostPerGram,
      });

      parsedWeightPerUnit = parsedWeightPerUnit ?? parsed.weightPerUnitGrams;
      parsedPrintTime = parsedPrintTime ?? parsed.printTimePerUnitSeconds;
      parsedMaterial = parsedMaterial ?? parsed.material;
      parsedPreviewUrl = parsedPreviewUrl ?? parsed.platePreviewUrl;
    }

    if (parsedWeightPerUnit === undefined || parsedWeightPerUnit < 0) {
      throw new AppError(
        'Informe weightPerUnitGrams ou envie um arquivo .gcode.3mf válido',
        400,
        'MISSING_PRODUCT_WEIGHT'
      );
    }

    const createdId = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(products)
        .values({
          sku: input.sku.trim().toUpperCase(),
          name: input.name.trim(),
          description: input.description ?? null,
          defaultMaterial: (parsedMaterial ?? 'PLA').trim().toUpperCase(),
          weightPerUnitGrams: formatDecimal(parsedWeightPerUnit, 2),
          printTimeSeconds: parsedPrintTime ?? 0,
          unitsPerPlate,
          platePreviewUrl: parsedPreviewUrl,
          laborAndEnergyCost: formatDecimal(input.laborAndEnergyCost ?? 0, 2),
          suggestedPrice: formatDecimal(input.suggestedPrice, 2),
          centralStockQuantity: input.centralStockQuantity ?? 0,
          active: input.active ?? true,
        })
        .$returningId();

      if (input.supplies && input.supplies.length > 0) {
        await this.syncProductSupplies(tx, inserted.id, input.supplies);
      }

      return inserted.id;
    });

    return this.getById(createdId);
  }

  public async update(id: number, input: UpdateProductInput): Promise<ProductWithSupplies> {
    const existing = await this.getById(id);

    const unitsPerPlate = input.unitsPerPlate ?? existing.unitsPerPlate;
    let nextWeight = input.weightPerUnitGrams;
    let nextTime = input.printTimeSeconds;
    let nextMaterial = input.defaultMaterial;
    let nextPreview = input.platePreviewUrl;

    if (input.threeMfBuffer) {
      const parsed = await threeMfParserService.parseBuffer(input.threeMfBuffer, {
        unitsPerPlate,
      });
      nextWeight = nextWeight ?? parsed.weightPerUnitGrams;
      nextTime = nextTime ?? parsed.printTimePerUnitSeconds;
      nextMaterial = nextMaterial ?? parsed.material;
      nextPreview = nextPreview ?? parsed.platePreviewUrl;
    }

    await db.transaction(async (tx) => {
      await tx
        .update(products)
        .set({
          ...(input.sku !== undefined ? { sku: input.sku.trim().toUpperCase() } : {}),
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(nextMaterial !== undefined
            ? { defaultMaterial: nextMaterial.trim().toUpperCase() }
            : {}),
          ...(nextWeight !== undefined
            ? { weightPerUnitGrams: formatDecimal(nextWeight, 2) }
            : {}),
          ...(nextTime !== undefined ? { printTimeSeconds: nextTime } : {}),
          ...(input.unitsPerPlate !== undefined ? { unitsPerPlate } : {}),
          ...(nextPreview !== undefined ? { platePreviewUrl: nextPreview } : {}),
          ...(input.laborAndEnergyCost !== undefined
            ? { laborAndEnergyCost: formatDecimal(input.laborAndEnergyCost, 2) }
            : {}),
          ...(input.suggestedPrice !== undefined
            ? { suggestedPrice: formatDecimal(input.suggestedPrice, 2) }
            : {}),
          ...(input.centralStockQuantity !== undefined
            ? { centralStockQuantity: input.centralStockQuantity }
            : {}),
          ...(input.active !== undefined ? { active: input.active } : {}),
        })
        .where(eq(products.id, id));

      if (input.supplies !== undefined) {
        await tx.delete(productSupplies).where(eq(productSupplies.productId, id));
        if (input.supplies.length > 0) {
          await this.syncProductSupplies(tx, id, input.supplies);
        }
      }
    });

    return this.getById(id);
  }

  public async remove(id: number, hardDelete = false): Promise<void> {
    await this.getById(id);
    if (hardDelete) {
      await db.delete(products).where(eq(products.id, id));
      return;
    }

    await db.update(products).set({ active: false }).where(eq(products.id, id));
  }

  private async syncProductSupplies(
    tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
    productId: number,
    items: ProductSupplyLinkInput[]
  ): Promise<void> {
    const supplyIds = [...new Set(items.map((item) => item.supplyId))];
    const existingSupplies = await tx
      .select({ id: supplies.id })
      .from(supplies)
      .where(inArray(supplies.id, supplyIds));

    if (existingSupplies.length !== supplyIds.length) {
      throw new AppError(
        'Um ou mais insumos informados não existem',
        400,
        'SUPPLY_NOT_FOUND'
      );
    }

    await tx.insert(productSupplies).values(
      items.map((item) => ({
        productId,
        supplyId: item.supplyId,
        quantityPerUnit: formatDecimal(item.quantityPerUnit, 2),
      }))
    );
  }

  private async attachSupplies(rows: Product[]): Promise<ProductWithSupplies[]> {
    if (rows.length === 0) return [];

    const productIds = rows.map((row) => row.id);
    const links = await db
      .select({
        id: productSupplies.id,
        productId: productSupplies.productId,
        supplyId: productSupplies.supplyId,
        quantityPerUnit: productSupplies.quantityPerUnit,
        name: supplies.name,
        unitCost: supplies.unitCost,
      })
      .from(productSupplies)
      .innerJoin(supplies, eq(productSupplies.supplyId, supplies.id))
      .where(inArray(productSupplies.productId, productIds));

    const byProduct = new Map<number, ProductSupplyDetail[]>();
    for (const link of links) {
      const list = byProduct.get(link.productId) ?? [];
      list.push({
        id: link.id,
        supplyId: link.supplyId,
        name: link.name,
        unitCost: link.unitCost,
        quantityPerUnit: link.quantityPerUnit,
      });
      byProduct.set(link.productId, list);
    }

    return rows.map((row) => {
      const itemSupplies = byProduct.get(row.id) ?? [];
      const estimatedSuppliesCost = itemSupplies.reduce((sum, item) => {
        return sum + Number(item.unitCost) * Number(item.quantityPerUnit);
      }, 0);

      return {
        ...row,
        supplies: itemSupplies,
        estimatedSuppliesCost: Math.round((estimatedSuppliesCost + Number.EPSILON) * 100) / 100,
      };
    });
  }
}

export const productsService = new ProductsService();
