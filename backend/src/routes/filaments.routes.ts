import { Router } from 'express';
import {
  createFilamentBodySchema,
  filamentIdParamSchema,
  filamentsController,
  listFilamentsQuerySchema,
  updateFilamentBodySchema,
} from '../controllers/filaments.controller';
import { validate } from '../middlewares/validate';

const router = Router();

router.get(
  '/',
  validate({ query: listFilamentsQuerySchema }),
  filamentsController.list.bind(filamentsController)
);

router.get(
  '/:id',
  validate({ params: filamentIdParamSchema }),
  filamentsController.getById.bind(filamentsController)
);

router.post(
  '/',
  validate({ body: createFilamentBodySchema }),
  filamentsController.create.bind(filamentsController)
);

router.patch(
  '/:id',
  validate({ params: filamentIdParamSchema, body: updateFilamentBodySchema }),
  filamentsController.update.bind(filamentsController)
);

router.delete(
  '/:id',
  validate({ params: filamentIdParamSchema }),
  filamentsController.remove.bind(filamentsController)
);

export default router;
