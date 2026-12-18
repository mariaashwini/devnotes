// DataSource for the TypeORM migration CLI (see the migration:* npm scripts).
// The backend is ES modules, so the CLI runs against the compiled files in dist.
import dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { validate } from './config/env.validation.js';

dotenv.config({ quiet: true });
const env = validate(process.env);

export default new DataSource({
  type: 'mariadb',
  host: env.DB_HOST,
  port: env.DB_PORT,
  username: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  charset: 'utf8mb4',
  // Same as app.module.ts: DATETIME columns hold UTC.
  timezone: 'Z',
  synchronize: false,
  migrationsRun: false,
  entities: ['dist/**/*.entity.js'],
  migrations: ['dist/migrations/*.js'],
});
