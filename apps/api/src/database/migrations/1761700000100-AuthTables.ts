import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Users + rotating refresh tokens, in the `app` schema (owned by the api service).
 * The signals service never reads these tables; it only verifies JWTs with the public key.
 */
export class AuthTables1761700000100 implements MigrationInterface {
  name = 'AuthTables1761700000100';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS app`);

    await queryRunner.query(`
      CREATE TABLE app.users (
        id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email         text NOT NULL,
        password_hash text NOT NULL,
        display_name  text,
        created_at    timestamptz NOT NULL DEFAULT now(),
        updated_at    timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX users_email_lower_uq ON app.users (lower(email))`);

    await queryRunner.query(`
      CREATE TABLE app.refresh_tokens (
        id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id     uuid NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
        family_id   uuid NOT NULL,
        token_hash  char(64) NOT NULL UNIQUE,
        expires_at  timestamptz NOT NULL,
        revoked_at  timestamptz,
        replaced_by uuid,
        user_agent  text,
        created_at  timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE INDEX refresh_tokens_user_idx ON app.refresh_tokens (user_id)`);
    await queryRunner.query(`CREATE INDEX refresh_tokens_family_idx ON app.refresh_tokens (family_id)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS app.refresh_tokens`);
    await queryRunner.query(`DROP TABLE IF EXISTS app.users`);
  }
}
