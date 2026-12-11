import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Brings your existing hand-written SQL (database/migrations/001 → 003) under TypeORM,
 * so there is ONE migration system with one history table and a working rollback.
 *
 * TODO (one-time):
 *   1. Paste the contents of 001_*.sql, 002_*.sql and 003_*.sql into UP_SQL below, in order.
 *   2. Write the matching DROP statements into DOWN_SQL (reverse order).
 *   3. If 001–003 ALREADY created a users table, delete it from here OR adapt
 *      1761700000100-AuthTables.ts so the two don't clash (see MIGRATION_GUIDE.md, step 6).
 *   4. If a database already has these tables (e.g. your local Docker DB), either reset it
 *      (`npm run db:reset`) or keep the IF NOT EXISTS guards in the SQL.
 *
 * Leaving both strings empty is safe: the migration records itself and does nothing.
 */
const UP_SQL = `
-- paste 001_*.sql here
-- paste 002_*.sql here
-- paste 003_*.sql here
`;

const DOWN_SQL = `
-- reverse of the above, e.g. DROP TABLE IF EXISTS ... CASCADE;
`;

const isBlank = (sql: string) => sql.replace(/--.*$/gm, '').trim() === '';

export class LegacySql1761700000000 implements MigrationInterface {
  name = 'LegacySql1761700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!isBlank(UP_SQL)) await queryRunner.query(UP_SQL);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!isBlank(DOWN_SQL)) await queryRunner.query(DOWN_SQL);
  }
}
