import cors from 'cors';
import express from 'express';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { env } from './config/env';
import { errorHandler } from './middlewares/errorHandler';
import apiRoutes from './routes';

const app = express();
app.set('trust proxy', 1);

const uploadDir = path.resolve(env.UPLOAD_DIR);
fs.mkdirSync(path.join(uploadDir, 'plates'), { recursive: true });

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(uploadDir));

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'trem-util-3d-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Rota não encontrada',
    },
  });
});

app.use(errorHandler);

export default app;
