import { Router } from 'express';
import { authenticateJWT } from '../middlewares/auth';
import authRoutes from './auth.routes';
import consignmentRoutes from './consignment.routes';
import dashboardRoutes from './dashboard.routes';
import filamentsRoutes from './filaments.routes';
import productionRoutes from './production.routes';
import productsRoutes from './products.routes';
import suppliesRoutes from './supplies.routes';
import trendsRoutes from './trends.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/filaments', authenticateJWT, filamentsRoutes);
router.use('/supplies', authenticateJWT, suppliesRoutes);
router.use('/products', authenticateJWT, productsRoutes);
router.use('/production', authenticateJWT, productionRoutes);
router.use('/consignment', authenticateJWT, consignmentRoutes);
router.use('/dashboard', authenticateJWT, dashboardRoutes);
router.use('/trends', authenticateJWT, trendsRoutes);

export default router;
