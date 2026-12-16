import { Router } from 'express';
import {
  consignmentController,
  createSettlementBodySchema,
  createStoreBodySchema,
  listSettlementsQuerySchema,
  settlementIdParamSchema,
  storeIdParamSchema,
  updateStoreBodySchema,
} from '../controllers/consignment.controller';
import { validate } from '../middlewares/validate';

const router = Router();

router.get('/stores', consignmentController.listStores.bind(consignmentController));

router.post(
  '/stores',
  validate({ body: createStoreBodySchema }),
  consignmentController.createStore.bind(consignmentController)
);

router.patch(
  '/stores/:id',
  validate({ params: storeIdParamSchema, body: updateStoreBodySchema }),
  consignmentController.updateStore.bind(consignmentController)
);

router.get(
  '/stores/:id/inventory',
  validate({ params: storeIdParamSchema }),
  consignmentController.getStoreInventory.bind(consignmentController)
);

router.post(
  '/stores/:id/settlements',
  validate({ params: storeIdParamSchema, body: createSettlementBodySchema }),
  consignmentController.createSettlement.bind(consignmentController)
);

router.get(
  '/settlements',
  validate({ query: listSettlementsQuerySchema }),
  consignmentController.listSettlements.bind(consignmentController)
);

router.patch(
  '/settlements/:id/pay',
  validate({ params: settlementIdParamSchema }),
  consignmentController.markSettlementPaid.bind(consignmentController)
);

export default router;
