import { Router } from 'express';
import { authController, loginBodySchema } from '../controllers/auth.controller';
import { authenticateJWT } from '../middlewares/auth';
import { validate } from '../middlewares/validate';

const router = Router();

router.post(
  '/login',
  validate({ body: loginBodySchema }),
  authController.login.bind(authController)
);

router.get('/me', authenticateJWT, authController.me.bind(authController));

export default router;
