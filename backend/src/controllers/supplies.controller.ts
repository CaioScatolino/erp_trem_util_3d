import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { suppliesService } from '../services/supplies.service';

export const supplyIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const createSupplyBodySchema = z.object({
  name: z.string().trim().min(1).max(160),
  unitCost: z.coerce.number().min(0),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  minStockAlert: z.coerce.number().int().min(0).default(10),
});

export const updateSupplyBodySchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  unitCost: z.coerce.number().min(0).optional(),
  stockQuantity: z.coerce.number().int().min(0).optional(),
  minStockAlert: z.coerce.number().int().min(0).optional(),
});

export class SuppliesController {
  public async list(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await suppliesService.list();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof supplyIdParamSchema>;
      const data = await suppliesService.getById(id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as z.infer<typeof createSupplyBodySchema>;
      const data = await suppliesService.create(body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof supplyIdParamSchema>;
      const body = req.body as z.infer<typeof updateSupplyBodySchema>;
      const data = await suppliesService.update(id, body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof supplyIdParamSchema>;
      await suppliesService.remove(id);
      res.status(200).json({ success: true, message: 'Insumo removido com sucesso' });
    } catch (error) {
      next(error);
    }
  }
}

export const suppliesController = new SuppliesController();
