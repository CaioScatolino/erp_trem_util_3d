import { and, desc, eq, SQL } from 'drizzle-orm';
import { db } from '../config/database';
import { Filament, filaments } from '../db/schema';
import { AppError } from '../utils/appError';

export interface ListFilamentsFilter {
  status?: 'ACTIVE' | 'EMPTY';
  material?: string;
  brand?: string;
}

export interface CreateFilamentInput {
  brand: string;
  material: string;
  color: string;
  initialWeightGrams: number;
  currentWeightGrams?: number;
  pricePaid: number;
  status?: 'ACTIVE' | 'EMPTY';
}

export interface UpdateFilamentInput {
  brand?: string;
  material?: string;
  color?: string;
  initialWeightGrams?: number;
  currentWeightGrams?: number;
  pricePaid?: number;
  status?: 'ACTIVE' | 'EMPTY';
}

function formatDecimal(value: number, scale: number): string {
  return value.toFixed(scale);
}

export class FilamentsService {
  public async list(filters: ListFilamentsFilter = {}): Promise<Filament[]> {
    const conditions: SQL[] = [];

    if (filters.status) {
      conditions.push(eq(filaments.status, filters.status));
    }
    if (filters.material) {
      conditions.push(eq(filaments.material, filters.material.toUpperCase()));
    }
    if (filters.brand) {
      conditions.push(eq(filaments.brand, filters.brand));
    }

    const query = db
      .select()
      .from(filaments)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(filaments.createdAt), desc(filaments.id));

    return query;
  }

  public async getById(id: number): Promise<Filament> {
    const [filament] = await db
      .select()
      .from(filaments)
      .where(eq(filaments.id, id))
      .limit(1);

    if (!filament) {
      throw new AppError('Filamento não encontrado', 404, 'FILAMENT_NOT_FOUND');
    }

    return filament;
  }

  public async create(input: CreateFilamentInput): Promise<Filament> {
    const initialWeight = input.initialWeightGrams;
    const currentWeight =
      input.currentWeightGrams !== undefined ? input.currentWeightGrams : initialWeight;
    const costPerGram = input.pricePaid / initialWeight;
    const status =
      input.status ?? (currentWeight <= 0 ? 'EMPTY' : 'ACTIVE');

    const [inserted] = await db
      .insert(filaments)
      .values({
        brand: input.brand.trim(),
        material: input.material.trim().toUpperCase(),
        color: input.color.trim(),
        initialWeightGrams: formatDecimal(initialWeight, 2),
        currentWeightGrams: formatDecimal(Math.max(0, currentWeight), 2),
        pricePaid: formatDecimal(input.pricePaid, 2),
        costPerGram: formatDecimal(costPerGram, 4),
        status,
      })
      .$returningId();

    return this.getById(inserted.id);
  }

  public async update(id: number, input: UpdateFilamentInput): Promise<Filament> {
    const existing = await this.getById(id);

    const nextInitialWeight =
      input.initialWeightGrams ?? Number(existing.initialWeightGrams);
    const nextPricePaid = input.pricePaid ?? Number(existing.pricePaid);
    const nextCurrentWeight =
      input.currentWeightGrams ?? Number(existing.currentWeightGrams);

    const nextCostPerGram = nextPricePaid / nextInitialWeight;
    const nextStatus =
      input.status ?? (nextCurrentWeight <= 0 ? 'EMPTY' : existing.status);

    await db
      .update(filaments)
      .set({
        ...(input.brand !== undefined ? { brand: input.brand.trim() } : {}),
        ...(input.material !== undefined
          ? { material: input.material.trim().toUpperCase() }
          : {}),
        ...(input.color !== undefined ? { color: input.color.trim() } : {}),
        initialWeightGrams: formatDecimal(nextInitialWeight, 2),
        currentWeightGrams: formatDecimal(Math.max(0, nextCurrentWeight), 2),
        pricePaid: formatDecimal(nextPricePaid, 2),
        costPerGram: formatDecimal(nextCostPerGram, 4),
        status: nextStatus,
      })
      .where(eq(filaments.id, id));

    return this.getById(id);
  }

  public async remove(id: number): Promise<void> {
    await this.getById(id);
    await db.delete(filaments).where(eq(filaments.id, id));
  }
}

export const filamentsService = new FilamentsService();
