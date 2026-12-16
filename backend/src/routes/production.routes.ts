import { Router } from 'express';
import {
  createProductionBodySchema,
  listProductionQuerySchema,
  productionController,
} from '../controllers/production.controller';
import { validate } from '../middlewares/validate';

const router = Router();

router.get(
  '/',
  validate({ query: listProductionQuerySchema }),
  productionController.list.bind(productionController)
);

router.post(
  '/',
  validate({ body: createProductionBodySchema }),
  productionController.create.bind(productionController)
);

export default router;
