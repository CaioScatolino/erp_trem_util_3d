import cron, { ScheduledTask } from 'node-cron';
import { env } from '../config/env';
import { googleAutocompleteService } from '../services/trends/googleAutocomplete.service';
import { marketplaceCollectorService } from '../services/trends/marketplaceCollector.service';
import { watchedProductsService } from '../services/trends/watchedProducts.service';

let scheduledTask: ScheduledTask | null = null;
let isRunning = false;

export async function runTrendsCollectionNow(seeds?: string[]) {
  if (isRunning) {
    return {
      skipped: true,
      message: 'Coleta diária de tendências já está em andamento',
    };
  }

  isRunning = true;
  try {
    const autocomplete = await googleAutocompleteService.collectAll(seeds);
    const snapshots = await marketplaceCollectorService.collectSnapshotsForKeywords();
    const watchedUpdated = await watchedProductsService.refreshAllDaily();

    return {
      skipped: false,
      autocomplete,
      snapshots,
      watchedUpdated,
      executedAt: new Date().toISOString(),
    };
  } finally {
    isRunning = false;
  }
}

export function startTrendsCronJob(): ScheduledTask | null {
  if (!env.TRENDS_CRON_ENABLED) {
    console.log('[TrendsCron] Disabled via TRENDS_CRON_ENABLED=false');
    return null;
  }

  if (!cron.validate(env.TRENDS_CRON_SCHEDULE)) {
    console.warn(`[TrendsCron] Invalid cron expression: ${env.TRENDS_CRON_SCHEDULE}`);
    return null;
  }

  if (scheduledTask) {
    return scheduledTask;
  }

  scheduledTask = cron.schedule(
    env.TRENDS_CRON_SCHEDULE,
    () => {
      console.log('[TrendsCron] Starting scheduled 06:00 market intelligence collection...');
      void runTrendsCollectionNow()
        .then((res) => console.log('[TrendsCron] Finished:', res))
        .catch((err) => console.error('[TrendsCron] Failed:', err));
    },
    {
      timezone: 'America/Sao_Paulo',
    }
  );

  console.log(
    `[TrendsCron] Scheduled "${env.TRENDS_CRON_SCHEDULE}" (America/Sao_Paulo)`
  );
  return scheduledTask;
}

export function stopTrendsCronJob(): void {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
