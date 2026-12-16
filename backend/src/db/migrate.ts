import path from 'path';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { db, pool } from '../config/database';

async function runMigrations() {
  const migrationsFolder = path.resolve(__dirname, 'migrations');
  console.log(`[Migrate] Applying migrations from ${migrationsFolder}...`);
  await migrate(db, { migrationsFolder });
  console.log('[Migrate] Migrations applied successfully.');
  await pool.end();
}

runMigrations().catch(async (err) => {
  console.error('[Migrate] Failed:', err);
  await pool.end();
  process.exit(1);
});
