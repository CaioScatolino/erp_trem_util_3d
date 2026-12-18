import { Router } from 'express';
import {
  analyzeProductBodySchema,
  collectBodySchema,
  createSeasonalBodySchema,
  createWatchedBodySchema,
  idParamSchema,
  radarQuerySchema,
  recordSnapshotBodySchema,
  trendsController,
  updateCostProfileBodySchema,
  updateSeasonalBodySchema,
} from '../controllers/trends.controller';
import { validate } from '../middlewares/validate';

const router = Router();

router.get('/ranking', trendsController.listRanking.bind(trendsController));
router.get('/preview', trendsController.getPreview.bind(trendsController));

router.get('/rising', trendsController.listRising.bind(trendsController));

router.get(
  '/radar',
  validate({ query: radarQuerySchema }),
  trendsController.getRadar.bind(trendsController)
);

router.post(
  '/collect',
  validate({ body: collectBodySchema }),
  trendsController.runCollect.bind(trendsController)
);

router.get('/cost-profile', trendsController.getCostProfile.bind(trendsController));

router.put(
  '/cost-profile',
  validate({ body: updateCostProfileBodySchema }),
  trendsController.updateCostProfile.bind(trendsController)
);

router.post(
  '/analyze',
  validate({ body: analyzeProductBodySchema }),
  trendsController.analyzeProduct.bind(trendsController)
);

router.get('/watched', trendsController.listWatched.bind(trendsController));

router.post(
  '/watched',
  validate({ body: createWatchedBodySchema }),
  trendsController.createWatched.bind(trendsController)
);

router.post(
  '/watched/:id/snapshot',
  validate({ params: idParamSchema, body: recordSnapshotBodySchema }),
  trendsController.recordWatchedSnapshot.bind(trendsController)
);

router.delete(
  '/watched/:id',
  validate({ params: idParamSchema }),
  trendsController.removeWatched.bind(trendsController)
);

router.get('/calendar', trendsController.listCalendar.bind(trendsController));

router.post(
  '/calendar',
  validate({ body: createSeasonalBodySchema }),
  trendsController.createCalendarEvent.bind(trendsController)
);

router.patch(
  '/calendar/:id',
  validate({ params: idParamSchema, body: updateSeasonalBodySchema }),
  trendsController.updateCalendarEvent.bind(trendsController)
);

router.delete(
  '/calendar/:id',
  validate({ params: idParamSchema }),
  trendsController.removeCalendarEvent.bind(trendsController)
);

export default router;
