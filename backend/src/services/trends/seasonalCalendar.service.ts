import { asc, eq } from 'drizzle-orm';
import { db } from '../../config/database';
import { SeasonalEvent, seasonalEvents } from '../../db/schema';
import { AppError } from '../../utils/appError';
import { parseJsonArray } from '../../utils/json';

export type SeasonalStatus = 'ON_TRACK' | 'START_NOW' | 'LOCAL_ONLY';

export interface SeasonalEventView extends SeasonalEvent {
  daysRemaining: number;
  startPrintingDate: string;
  status: SeasonalStatus;
  statusLabel: string;
}

export interface CreateSeasonalEventInput {
  name: string;
  eventDate: string;
  leadTimeDays?: number;
  suggestedProducts?: string[];
  notes?: string | null;
}

function getNextOccurrence(month: number, day: number): string {
  const now = new Date();
  const currentYear = now.getFullYear();
  let target = new Date(currentYear, month - 1, day);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (target < todayMidnight) {
    target = new Date(currentYear + 1, month - 1, day);
  }
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export class SeasonalCalendarService {
  private async ensureDefaultEvents(): Promise<void> {
    const existing = await db.select({ id: seasonalEvents.id }).from(seasonalEvents).limit(1);
    if (existing.length > 0) return;

    const defaults = [
      {
        name: 'Volta às Aulas',
        eventDate: getNextOccurrence(2, 1),
        leadTimeDays: 21,
        suggestedProducts: ['Organizador de Mesa', 'Porta-Lápis Modular', 'Chaveiro Nome Personalizado'],
        notes: 'Foco em kits escolares e identificadores de mochila',
      },
      {
        name: 'Páscoa',
        eventDate: getNextOccurrence(4, 5),
        leadTimeDays: 21,
        suggestedProducts: ['Porta-Ovos Temático', 'Coelho Articulado', 'Cortador de Biscoito Páscoa'],
        notes: 'Alta demanda para confeiteiras e lembranças',
      },
      {
        name: 'Dia das Mães',
        eventDate: getNextOccurrence(5, 10),
        leadTimeDays: 21,
        suggestedProducts: ['Vaso Geométrico', 'Porta-Joias', 'Suporte de Celular Personalizado'],
        notes: 'Kits decorativos e presentes utilitários',
      },
      {
        name: 'Dia dos Namorados',
        eventDate: getNextOccurrence(6, 12),
        leadTimeDays: 21,
        suggestedProducts: ['Luminária Lua/Coração', 'Porta-Retrato 3D', 'Chaveiro Casal'],
        notes: 'Itens personalizáveis com nomes/datas',
      },
      {
        name: 'Dia dos Pais',
        eventDate: getNextOccurrence(8, 9),
        leadTimeDays: 21,
        suggestedProducts: ['Suporte de Controle/Headset', 'Organizador de Ferramentas', 'Suporte de Celular Carro'],
        notes: 'Linha engenharia, escritório e oficina',
      },
      {
        name: 'Dia das Crianças',
        eventDate: getNextOccurrence(10, 12),
        leadTimeDays: 21,
        suggestedProducts: ['Dinossauro Articulado', 'Organizador de Lápis Gamer', 'Cofrinho 3D'],
        notes: 'Brinquedos articulados sem risco de IP',
      },
      {
        name: 'Black Friday',
        eventDate: getNextOccurrence(11, 27),
        leadTimeDays: 21,
        suggestedProducts: ['Kits Organizadores', 'Suportes Notebook/Monitor', 'Combos Atacado Lojas'],
        notes: 'Estoque reforçado dos campeões de giro',
      },
      {
        name: 'Natal',
        eventDate: getNextOccurrence(12, 25),
        leadTimeDays: 21,
        suggestedProducts: ['Bola de Natal Personalizada', 'Enfeites Árvore 3D', 'Presépio Minimalista'],
        notes: 'Pico anual de vendas em marketplaces e lojas físicas',
      },
    ];

    await db.insert(seasonalEvents).values(
      defaults.map((ev) => ({
        ...ev,
        active: true,
      }))
    );
  }

  private enrichEvent(event: SeasonalEvent): SeasonalEventView {
    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [year, month, day] = event.eventDate.split('-').map(Number);
    const targetDate = new Date(year, month - 1, day);

    const diffMs = targetDate.getTime() - todayMidnight.getTime();
    const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    const startDate = new Date(targetDate.getTime() - event.leadTimeDays * 24 * 60 * 60 * 1000);
    const startPrintingDate = startDate.toISOString().slice(0, 10);

    let status: SeasonalStatus = 'ON_TRACK';
    let statusLabel = 'No prazo';

    if (daysRemaining < event.leadTimeDays) {
      status = 'LOCAL_ONLY';
      statusLabel = 'Tarde para envio - foco local';
    } else if (daysRemaining <= event.leadTimeDays + 14) {
      status = 'START_NOW';
      statusLabel = 'Comece agora';
    }

    return {
      ...event,
      suggestedProducts: parseJsonArray<string>(event.suggestedProducts),
      daysRemaining,
      startPrintingDate,
      status,
      statusLabel,
    };
  }

  public async list(): Promise<SeasonalEventView[]> {
    await this.ensureDefaultEvents();

    const rows = await db
      .select()
      .from(seasonalEvents)
      .where(eq(seasonalEvents.active, true))
      .orderBy(asc(seasonalEvents.eventDate));

    return rows.map((ev) => this.enrichEvent(ev));
  }

  public async create(input: CreateSeasonalEventInput): Promise<SeasonalEventView> {
    const [inserted] = await db
      .insert(seasonalEvents)
      .values({
        name: input.name.trim(),
        eventDate: input.eventDate,
        leadTimeDays: input.leadTimeDays ?? 21,
        suggestedProducts: input.suggestedProducts ?? [],
        notes: input.notes ?? null,
        active: true,
      })
      .$returningId();

    const [created] = await db
      .select()
      .from(seasonalEvents)
      .where(eq(seasonalEvents.id, inserted.id))
      .limit(1);

    return this.enrichEvent(created);
  }

  public async update(
    id: number,
    input: Partial<CreateSeasonalEventInput>
  ): Promise<SeasonalEventView> {
    const [existing] = await db
      .select()
      .from(seasonalEvents)
      .where(eq(seasonalEvents.id, id))
      .limit(1);

    if (!existing) {
      throw new AppError('Data sazonal não encontrada', 404, 'EVENT_NOT_FOUND');
    }

    await db
      .update(seasonalEvents)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.eventDate !== undefined ? { eventDate: input.eventDate } : {}),
        ...(input.leadTimeDays !== undefined ? { leadTimeDays: input.leadTimeDays } : {}),
        ...(input.suggestedProducts !== undefined
          ? { suggestedProducts: input.suggestedProducts }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      })
      .where(eq(seasonalEvents.id, id));

    const [updated] = await db
      .select()
      .from(seasonalEvents)
      .where(eq(seasonalEvents.id, id))
      .limit(1);

    return this.enrichEvent(updated);
  }

  public async remove(id: number): Promise<void> {
    const [existing] = await db
      .select()
      .from(seasonalEvents)
      .where(eq(seasonalEvents.id, id))
      .limit(1);

    if (!existing) {
      throw new AppError('Data sazonal não encontrada', 404, 'EVENT_NOT_FOUND');
    }

    await db.delete(seasonalEvents).where(eq(seasonalEvents.id, id));
  }
}

export const seasonalCalendarService = new SeasonalCalendarService();
