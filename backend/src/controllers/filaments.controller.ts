import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { filamentsService } from '../services/filaments.service';

export const filamentIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const listFilamentsQuerySchema = z.object({
  status: z.enum(['ACTIVE', 'EMPTY']).optional(),
  material: z.string().trim().min(1).optional(),
  brand: z.string().trim().min(1).optional(),
});

export const createFilamentBodySchema = z.object({
  brand: z.string().trim().min(1).max(120),
  material: z.string().trim().min(1).max(50),
  color: z.string().trim().min(1).max(80),
  initialWeightGrams: z.coerce.number().positive(),
  currentWeightGrams: z.coerce.number().min(0).optional(),
  pricePaid: z.coerce.number().min(0),
  status: z.enum(['ACTIVE', 'EMPTY']).optional(),
});

export const updateFilamentBodySchema = z.object({
  brand: z.string().trim().min(1).max(120).optional(),
  material: z.string().trim().min(1).max(50).optional(),
  color: z.string().trim().min(1).max(80).optional(),
  initialWeightGrams: z.coerce.number().positive().optional(),
  currentWeightGrams: z.coerce.number().min(0).optional(),
  pricePaid: z.coerce.number().min(0).optional(),
  status: z.enum(['ACTIVE', 'EMPTY']).optional(),
});

export class FilamentsController {
  public async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = req.query as z.infer<typeof listFilamentsQuerySchema>;
      const data = await filamentsService.list(filters);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof filamentIdParamSchema>;
      const data = await filamentsService.getById(id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as z.infer<typeof createFilamentBodySchema>;
      const data = await filamentsService.create(body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof filamentIdParamSchema>;
      const body = req.body as z.infer<typeof updateFilamentBodySchema>;
      const data = await filamentsService.update(id, body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof filamentIdParamSchema>;
      await filamentsService.remove(id);
      res.status(200).json({ success: true, message: 'Filamento removido com sucesso' });
    } catch (error) {
      next(error);
    }
  }
}

export const filamentsController = new FilamentsController();
