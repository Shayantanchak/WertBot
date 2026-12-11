// Runs pending migrations, then exits. The container runs this before `node dist/main.js`.
// Roll back one step with: npm run db:revert (locally) or your host's shell.
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { loadDbEnv } from '../config/env';
import { buildDataSourceOptions } from './data-source';

async function run(): Promise<void> {
  const dataSource = new DataSource(buildDataSourceOptions(loadDbEnv()));
  await dataSource.initialize();
  try {
    const applied = await dataSource.runMigrations({ transaction: 'each' });
    console.log(
      applied.length
        ? `Applied ${applied.length} migration(s): ${applied.map((m) => m.name).join(', ')}`
        : 'Database schema is up to date.',
    );
  } finally {
    await dataSource.destroy();
  }
}

run().catch((error: unknown) => {
  console.error('Migration failed:', error);
  process.exit(1);
});
