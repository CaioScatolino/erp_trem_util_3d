import app from './app';
import { pool } from './config/database';
import { env } from './config/env';
import { getRedisClient } from './config/redis';
import { startTrendsCronJob, stopTrendsCronJob } from './jobs/trendsCollector.job';

async function bootstrap() {
  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.connect();
      console.log('[Redis] Connected');
    } catch (err) {
      console.warn('[Redis] Unavailable on startup, continuing without cache:', (err as Error).message);
    }
  }

  const server = app.listen(env.PORT, () => {
    console.log(`[Trem Útil 3D API] Running on port ${env.PORT} (${env.NODE_ENV})`);
    startTrendsCronJob();
  });

  const shutdown = async (signal: string) => {
    console.log(`[Shutdown] Received ${signal}`);
    stopTrendsCronJob();
    server.close(async () => {
      await pool.end();
      if (redis) {
        redis.disconnect();
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap();
