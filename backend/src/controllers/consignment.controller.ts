import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { consignmentService } from '../services/consignment.service';

export const storeIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const settlementIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const createStoreBodySchema = z.object({
  name: z.string().trim().min(1).max(160),
  contactName: z.string().trim().min(1).max(120),
  whatsappNumber: z.string().trim().min(8).max(30),
  commissionPercentage: z.coerce.number().min(0).max(100).default(30),
  address: z.string().trim().min(1).max(255),
  active: z.boolean().optional().default(true),
});

export const updateStoreBodySchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  contactName: z.string().trim().min(1).max(120).optional(),
  whatsappNumber: z.string().trim().min(8).max(30).optional(),
  commissionPercentage: z.coerce.number().min(0).max(100).optional(),
  address: z.string().trim().min(1).max(255).optional(),
  active: z.boolean().optional(),
});

const settlementLineSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive(),
  unitPrice: z.coerce.number().min(0).optional(),
});

export const createSettlementBodySchema = z.object({
  itemsSold: z.array(settlementLineSchema).default([]),
  itemsRestocked: z.array(settlementLineSchema).default([]),
  sendWhatsapp: z.boolean().optional().default(true),
});

export const listSettlementsQuerySchema = z.object({
  storeId: z.coerce.number().int().positive().optional(),
});

export class ConsignmentController {
  public async listStores(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await consignmentService.listStores();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async createStore(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as z.infer<typeof createStoreBodySchema>;
      const data = await consignmentService.createStore(body);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async updateStore(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof storeIdParamSchema>;
      const body = req.body as z.infer<typeof updateStoreBodySchema>;
      const data = await consignmentService.updateStore(id, body);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async getStoreInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof storeIdParamSchema>;
      const data = await consignmentService.getStoreInventory(id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async listSettlements(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { storeId } = req.query as unknown as z.infer<typeof listSettlementsQuerySchema>;
      const data = await consignmentService.listSettlements(storeId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async createSettlement(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof storeIdParamSchema>;
      const body = req.body as z.infer<typeof createSettlementBodySchema>;
      const data = await consignmentService.createSettlement({
        storeId: id,
        ...body,
      });
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async markSettlementPaid(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof settlementIdParamSchema>;
      const data = await consignmentService.markSettlementPaid(id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
}

export const consignmentController = new ConsignmentController();
