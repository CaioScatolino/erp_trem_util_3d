import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { productsService } from '../services/products.service';
import { threeMfParserService } from '../services/threeMfParser.service';
import { AppError } from '../utils/appError';

const supplyLinkSchema = z.object({
  supplyId: z.coerce.number().int().positive(),
  quantityPerUnit: z.coerce.number().positive(),
});

const suppliesFieldSchema = z.preprocess((raw) => {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    try {
      return JSON.parse(trimmed);
    } catch {
      return raw;
    }
  }
  return raw;
}, z.array(supplyLinkSchema));

const booleanFieldSchema = z.preprocess((raw) => {
  if (typeof raw === 'string') {
    if (raw.toLowerCase() === 'true') return true;
    if (raw.toLowerCase() === 'false') return false;
  }
  return raw;
}, z.boolean());

export const productIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const listProductsQuerySchema = z.object({
  q: z.string().trim().optional(),
  active: booleanFieldSchema.optional(),
  material: z.string().trim().min(1).optional(),
});

export const parseThreeMfBodySchema = z.object({
  unitsPerPlate: z.coerce.number().int().min(1).default(1),
  filamentCostPerGram: z.coerce.number().min(0).optional(),
});

export const createProductBodySchema = z.object({
  sku: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(180),
  description: z.string().trim().optional().nullable(),
  defaultMaterial: z.string().trim().min(1).max(50).optional(),
  weightPerUnitGrams: z.coerce.number().min(0).optional(),
  printTimeSeconds: z.coerce.number().int().min(0).optional(),
  unitsPerPlate: z.coerce.number().int().min(1).default(1),
  platePreviewUrl: z.string().trim().max(512).optional().nullable(),
  laborAndEnergyCost: z.coerce.number().min(0).default(0),
  suggestedPrice: z.coerce.number().min(0),
  centralStockQuantity: z.coerce.number().int().min(0).default(0),
  active: booleanFieldSchema.default(true),
  supplies: suppliesFieldSchema.optional(),
  filamentCostPerGram: z.coerce.number().min(0).optional(),
});

export const updateProductBodySchema = z.object({
  sku: z.string().trim().min(1).max(64).optional(),
  name: z.string().trim().min(1).max(180).optional(),
  description: z.string().trim().optional().nullable(),
  defaultMaterial: z.string().trim().min(1).max(50).optional(),
  weightPerUnitGrams: z.coerce.number().min(0).optional(),
  printTimeSeconds: z.coerce.number().int().min(0).optional(),
  unitsPerPlate: z.coerce.number().int().min(1).optional(),
  platePreviewUrl: z.string().trim().max(512).optional().nullable(),
  laborAndEnergyCost: z.coerce.number().min(0).optional(),
  suggestedPrice: z.coerce.number().min(0).optional(),
  centralStockQuantity: z.coerce.number().int().min(0).optional(),
  active: booleanFieldSchema.optional(),
  supplies: suppliesFieldSchema.optional(),
});

export const deleteProductQuerySchema = z.object({
  hard: booleanFieldSchema.optional().default(false),
});

export class ProductsController {
  public async parseThreeMf(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError(
          'Arquivo .gcode.3mf é obrigatório no campo "file"',
          400,
          'MISSING_3MF_FILE'
        );
      }

      const body = parseThreeMfBodySchema.parse(req.body);
      const data = await threeMfParserService.parseBuffer(req.file.buffer, {
        unitsPerPlate: body.unitsPerPlate,
        filamentCostPerGram: body.filamentCostPerGram,
      });

      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = req.query as unknown as z.infer<typeof listProductsQuerySchema>;
      const data = await productsService.list(filters);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof productIdParamSchema>;
      const data = await productsService.getById(id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = createProductBodySchema.parse(req.body);
      const data = await productsService.create({
        ...body,
        threeMfBuffer: req.file?.buffer,
      });
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof productIdParamSchema>;
      const body = updateProductBodySchema.parse(req.body);
      const data = await productsService.update(id, {
        ...body,
        threeMfBuffer: req.file?.buffer,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  public async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as z.infer<typeof productIdParamSchema>;
      const { hard } = req.query as unknown as z.infer<typeof deleteProductQuerySchema>;
      await productsService.remove(id, hard);
      res.status(200).json({
        success: true,
        message: hard ? 'Produto removido permanentemente' : 'Produto desativado com sucesso',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const productsController = new ProductsController();
