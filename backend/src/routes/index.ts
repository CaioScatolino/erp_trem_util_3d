import { Router } from 'express';
import consignmentRoutes from './consignment.routes';
import dashboardRoutes from './dashboard.routes';
import filamentsRoutes from './filaments.routes';
import productionRoutes from './production.routes';
import productsRoutes from './products.routes';
import suppliesRoutes from './supplies.routes';

const router = Router();

router.use('/filaments', filamentsRoutes);
router.use('/supplies', suppliesRoutes);
router.use('/products', productsRoutes);
router.use('/production', productionRoutes);
router.use('/consignment', consignmentRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
