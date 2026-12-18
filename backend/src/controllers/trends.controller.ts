import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { runTrendsCollectionNow } from '../jobs/trendsCollector.job';
import { curatedRankingService } from '../services/trends/curatedRanking.service';
import { googleAutocompleteService } from '../services/trends/googleAutocomplete.service';
import { marketplaceCollectorService } from '../services/trends/marketplaceCollector.service';
import { productAnalyzerService } from '../services/trends/productAnalyzer.service';
import { seasonalCalendarService } from '../services/trends/seasonalCalendar.service';
import { watchedProductsService } from '../services/trends/watchedProducts.service';

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const radarQuerySchema = z.object({
  hideIpRisk: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  minScore: z.coerce.number().int().min(0).max(100).optional(),
});

export const collectBodySchema = z.object({
  seeds: z.array(z.string().trim().min(2)).optional(),
});

export const updateCostProfileBodySchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  printerModel: z.string().trim().min(1).max(120).optional(),
  printerPowerWatts: z.coerce.number().int().positive().optional(),
  filamentCostPerKg: z.coerce.number().min(0).optional(),
  kwhCost: z.coerce.number().min(0).optional(),
  packagingCost: z.coerce.number().min(0).optional(),
  taxRegime: z.enum(['CPF', 'MEI']).optional(),
  shopeeCommissionPct: z.coerce.number().min(0).max(100).optional(),
  shopeeFixedFee: z.coerce.number().min(0).optional(),
  mlCommissionPct: z.coerce.number().min(0).max(100).optional(),
  mlFixedFee: z.coerce.number().min(0).optional(),
  optionalTaxPct: z.coerce.number().min(0).max(100).optional(),
});

export const analyzeProductBodySchema = z.object({
  url: z.string().trim().optional(),
  pastedText: z.string().optional(),
  title: z.string().trim().optional(),
  price: z.coerce.number().min(0).optional(),
  sales: z.coerce.number().int().min(0).optional(),
  reviews: z.coerce.number().int().min(0).optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  marketplace: z.enum(['SHOPEE', 'MERCADO_LIVRE', 'OTHER']).optional(),
  weightGrams: z.coerce.number().positive(),
  printTimeMinutes: z.coerce.number().int().positive(),
  taxRegime: z.enum(['CPF', 'MEI']).optional(),
  includeOptionalTax: z.boolean().optional(),
});

export const createWatchedBodySchema = z.object({
  title: z.string().trim().min(1).max(255),
  marketplace: z.enum(['SHOPEE', 'MERCADO_LIVRE', 'OTHER']).default('SHOPEE'),
  productUrl: z.string().trim().optional().nullable(),
  externalId: z.string().trim().optional().nullable(),
  currentPrice: z.coerce.number().min(0),
  currentSales: z.coerce.number().int().min(0).default(0),
  rating: z.coerce.number().min(0).max(5).optional().nullable(),
  reviewsCount: z.coerce.number().int().min(0).default(0),
  estimatedWeightGrams: z.coerce.number().min(0).optional().nullable(),
  estimatedPrintMinutes: z.coerce.number().int().min(0).optional().nullable(),
  estimatedNetProfit: z.coerce.number().optional().nullable(),
  estimatedProfitPerHour: z.coerce.number().optional().nullable(),
});

export const recordSnapshotBodySchema = z.object({
  price: z.coerce.number().min(0).optional(),
  salesCount: z.coerce.number().int().min(0),
});

export const createSeasonalBodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  leadTimeDays: z.coerce.number().int().min(1).max(120).default(21),
  suggestedProducts: z.array(z.string().trim().min(1)).default([]),
  notes: z.string().trim().max(255).optional().nullable(),
});

export const updateSeasonalBodySchema = createSeasonalBodySchema.partial();

export class TrendsController {
  public async listRanking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category =
        typeof req.query.category === 'string' ? req.query.category : undefined;
      const data = curatedRankingService.list(category);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async getPreview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const data = await curatedRankingService.resolvePreview(q);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async listRising(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await googleAutocompleteService.listRising();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async getRadar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as z.infer<typeof radarQuerySchema>;
      const data = await marketplaceCollectorService.getRadar(query);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async runCollect(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as z.infer<typeof collectBodySchema>;
      const data = await runTrendsCollectionNow(body?.seeds);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async getCostProfile(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await productAnalyzerService.getDefaultCostProfile();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async updateCostProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as z.infer<typeof updateCostProfileBodySchema>;
      const data = await productAnalyzerService.updateDefaultCostProfile(body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async analyzeProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as z.infer<typeof analyzeProductBodySchema>;
      const data = await productAnalyzerService.analyzeProduct(body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async listWatched(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await watchedProductsService.list();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async createWatched(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as z.infer<typeof createWatchedBodySchema>;
      const data = await watchedProductsService.create(body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async recordWatchedSnapshot(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof recordSnapshotBodySchema>;
      const data = await watchedProductsService.recordSnapshot(id, body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async removeWatched(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
      await watchedProductsService.remove(id);
      res.status(200).json({ success: true, message: 'Produto removido do acompanhamento' });
    } catch (error) {
      next(error);
    }
  }

  public async listCalendar(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await seasonalCalendarService.list();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async createCalendarEvent(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const body = req.body as z.infer<typeof createSeasonalBodySchema>;
      const data = await seasonalCalendarService.create(body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async updateCalendarEvent(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
      const body = req.body as z.infer<typeof updateSeasonalBodySchema>;
      const data = await seasonalCalendarService.update(id, body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async removeCalendarEvent(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof idParamSchema>;
      await seasonalCalendarService.remove(id);
      res.status(200).json({ success: true, message: 'Data sazonal removida' });
    } catch (error) {
      next(error);
    }
  }
}

export const trendsController = new TrendsController();
