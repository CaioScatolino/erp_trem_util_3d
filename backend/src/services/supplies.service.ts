import { asc, eq } from 'drizzle-orm';
import { db } from '../config/database';
import { supplies, Supply } from '../db/schema';
import { AppError } from '../utils/appError';

export interface CreateSupplyInput {
  name: string;
  unitCost: number;
  stockQuantity: number;
  minStockAlert: number;
}

export interface UpdateSupplyInput {
  name?: string;
  unitCost?: number;
  stockQuantity?: number;
  minStockAlert?: number;
}

export class SuppliesService {
  public async list(): Promise<Supply[]> {
    return db.select().from(supplies).orderBy(asc(supplies.name));
  }

  public async getById(id: number): Promise<Supply> {
    const [supply] = await db
      .select()
      .from(supplies)
      .where(eq(supplies.id, id))
      .limit(1);

    if (!supply) {
      throw new AppError('Insumo não encontrado', 404, 'SUPPLY_NOT_FOUND');
    }

    return supply;
  }

  public async create(input: CreateSupplyInput): Promise<Supply> {
    const [inserted] = await db
      .insert(supplies)
      .values({
        name: input.name.trim(),
        unitCost: input.unitCost.toFixed(4),
        stockQuantity: input.stockQuantity,
        minStockAlert: input.minStockAlert,
      })
      .$returningId();

    return this.getById(inserted.id);
  }

  public async update(id: number, input: UpdateSupplyInput): Promise<Supply> {
    await this.getById(id);

    await db
      .update(supplies)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.unitCost !== undefined ? { unitCost: input.unitCost.toFixed(4) } : {}),
        ...(input.stockQuantity !== undefined ? { stockQuantity: input.stockQuantity } : {}),
        ...(input.minStockAlert !== undefined ? { minStockAlert: input.minStockAlert } : {}),
      })
      .where(eq(supplies.id, id));

    return this.getById(id);
  }

  public async remove(id: number): Promise<void> {
    await this.getById(id);
    await db.delete(supplies).where(eq(supplies.id, id));
  }
}

export const suppliesService = new SuppliesService();
