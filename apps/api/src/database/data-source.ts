import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import type { DbEnv } from '../config/env';

/**
 * Single source of truth for DB settings, shared by the Nest app, the TypeORM CLI
 * and the container migration runner. `synchronize` is always off: schema changes
 * go through migrations only.
 */
export function buildDataSourceOptions(env: DbEnv): DataSourceOptions {
  const ssl =
    env.DATABASE_SSL === 'disable' ? false : { rejectUnauthorized: env.DATABASE_SSL === 'verify-full' };

  return {
    type: 'postgres',
    url: env.DATABASE_URL,
    ssl,
    synchronize: false,
    migrationsTableName: 'typeorm_migrations',
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
    extra: {
      max: 10, // pool size; keep low on serverless Postgres (Neon) free tiers
      connectionTimeoutMillis: 5000,
      statement_timeout: 15000,
    },
  };
}
