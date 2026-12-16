import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { productionService } from '../services/production.service';

export const listProductionQuerySchema = z.object({
  shift: z.enum(['MORNING', 'AFTERNOON', 'NIGHT']).optional(),
  productId: z.coerce.number().int().positive().optional(),
});

export const createProductionBodySchema = z.object({
  productId: z.coerce.number().int().positive(),
  filamentId: z.coerce.number().int().positive(),
  platesPrinted: z.coerce.number().int().positive(),
  unitsProduced: z.coerce.number().int().positive(),
  totalWeightUsedGrams: z.coerce.number().positive().optional(),
  failedUnits: z.coerce.number().int().min(0).default(0),
  shift: z.enum(['MORNING', 'AFTERNOON', 'NIGHT']),
});

export class ProductionController {
  public async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = req.query as unknown as z.infer<typeof listProductionQuerySchema>;
      const data = await productionService.list(filters);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as z.infer<typeof createProductionBodySchema>;
      const data = await productionService.create(body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}

export const productionController = new ProductionController();
