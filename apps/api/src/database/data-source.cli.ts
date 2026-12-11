// Used only by the TypeORM CLI (npm run db:migrate / db:revert). Not imported by the app.
import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { loadDbEnv } from '../config/env';
import { buildDataSourceOptions } from './data-source';

export default new DataSource(buildDataSourceOptions(loadDbEnv()));
