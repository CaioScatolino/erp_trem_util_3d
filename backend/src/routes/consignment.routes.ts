import { Router } from 'express';

const router = Router();

router.get('/', (_req, res) => {
  res.status(501).json({
    success: false,
    error: {
      code: 'NOT_IMPLEMENTED',
      message: 'Módulo de Consignação planejado para a Etapa 2',
    },
  });
});

export default router;
