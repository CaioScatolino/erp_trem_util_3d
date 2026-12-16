import { Router } from 'express';
import {
  createSupplyBodySchema,
  suppliesController,
  supplyIdParamSchema,
  updateSupplyBodySchema,
} from '../controllers/supplies.controller';
import { validate } from '../middlewares/validate';

const router = Router();

router.get('/', suppliesController.list.bind(suppliesController));

router.get(
  '/:id',
  validate({ params: supplyIdParamSchema }),
  suppliesController.getById.bind(suppliesController)
);

router.post(
  '/',
  validate({ body: createSupplyBodySchema }),
  suppliesController.create.bind(suppliesController)
);

router.patch(
  '/:id',
  validate({ params: supplyIdParamSchema, body: updateSupplyBodySchema }),
  suppliesController.update.bind(suppliesController)
);

router.delete(
  '/:id',
  validate({ params: supplyIdParamSchema }),
  suppliesController.remove.bind(suppliesController)
);

export default router;
