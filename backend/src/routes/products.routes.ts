import { Router } from 'express';
import {
  deleteProductQuerySchema,
  listProductsQuerySchema,
  productIdParamSchema,
  productsController,
} from '../controllers/products.controller';
import { uploadThreeMf } from '../middlewares/upload';
import { validate } from '../middlewares/validate';

const router = Router();

router.post(
  '/parse-3mf',
  uploadThreeMf.single('file'),
  productsController.parseThreeMf.bind(productsController)
);

router.get(
  '/',
  validate({ query: listProductsQuerySchema }),
  productsController.list.bind(productsController)
);

router.get(
  '/:id',
  validate({ params: productIdParamSchema }),
  productsController.getById.bind(productsController)
);

router.post(
  '/',
  uploadThreeMf.single('file'),
  productsController.create.bind(productsController)
);

router.patch(
  '/:id',
  validate({ params: productIdParamSchema }),
  uploadThreeMf.single('file'),
  productsController.update.bind(productsController)
);

router.delete(
  '/:id',
  validate({ params: productIdParamSchema, query: deleteProductQuerySchema }),
  productsController.remove.bind(productsController)
);

export default router;
