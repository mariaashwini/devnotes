/// <reference types="vite/client" />
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getStorageToken, type ThrottlerStorage } from '@nestjs/throttler';
import { App } from 'supertest/types.js';
import { DataSource, type DataSourceOptions, type MigrationInterface } from 'typeorm';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';

// Every migration file in src/migrations, loaded by Vite (no build step needed).
const migrationFiles = import.meta.glob<Record<string, unknown>>(
  '../../src/migrations/*.ts',
  { eager: true },
);

// Each file exports one migration class; at runtime a class is a function.
const migrations: (new () => MigrationInterface)[] = [];
for (const file of Object.values(migrationFiles)) {
  for (const exported of Object.values(file)) {
    if (typeof exported === 'function') {
      migrations.push(exported as new () => MigrationInterface);
    }
  }
}

/**
 * Throttler storage that never counts a request, so no limit is ever hit.
 * The ThrottlerGuard and @Throttle decorators still run as in production;
 * only the counting is switched off.
 */
const noThrottlingStorage: ThrottlerStorage = {
  increment: async (_key, ttl) => ({
    totalHits: 1,
    timeToExpire: Math.ceil(ttl / 1000),
    isBlocked: false,
    timeToBlockExpire: 0,
  }),
};

export type TestAppOptions = {
  /**
   * 'off' (default): requests are never throttled, so suites can register and
   * sign in as often as they need. 'real': the production limits apply
   * (NFR-3 tests only). Each app has its own in-memory counters.
   */
  throttling?: 'off' | 'real';
};

/**
 * Boots the full app with the same middleware, pipes and filters as main.ts,
 * and runs any pending migrations on the test database.
 */
export async function createTestApp(
  options: TestAppOptions = {},
): Promise<INestApplication<App>> {
  let builder = Test.createTestingModule({ imports: [AppModule] });
  // Throttling is off unless a test asks for the real limits.
  if (options.throttling !== 'real') {
    builder = builder
      .overrideProvider(getStorageToken())
      .useValue(noThrottlingStorage);
  }
  const moduleRef = await builder.compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();

  await assertTestDatabase(app);
  await runMigrations(app);
  return app;
}

/** Empties every entity table (the migrations table is left alone). */
export async function clearDatabase(app: INestApplication): Promise<void> {
  await assertTestDatabase(app);
  const dataSource = app.get(DataSource);
  const tables = dataSource.entityMetadatas.map((meta) => meta.tableName);

  // FOREIGN_KEY_CHECKS is per connection, so everything runs on one.
  const runner = dataSource.createQueryRunner();
  try {
    await runner.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const table of tables) {
      // Table names come from entity metadata, never from user input.
      await runner.query(`TRUNCATE TABLE \`${table}\``);
    }
  } finally {
    await runner.query('SET FOREIGN_KEY_CHECKS = 1');
    await runner.release();
  }
}

/**
 * Registers the usual hooks for an e2e file: app and migrations before all
 * tests, empty tables before each test, close after all. Read `.app` inside
 * tests or hooks, not at the top of a describe block.
 */
export function useTestApp(options: TestAppOptions = {}): {
  readonly app: INestApplication<App>;
} {
  let app: INestApplication<App> | undefined;

  beforeAll(async () => {
    app = await createTestApp(options);
  });
  beforeEach(async () => {
    await clearDatabase(app!);
  });
  afterAll(async () => {
    await app?.close();
  });

  return {
    get app() {
      if (!app) throw new Error('The test app is not ready yet');
      return app;
    },
  };
}

/**
 * Second line of defence after setup-e2e.ts: asks the live connection which
 * database it is on, and refuses to touch one that doesn't end in _test.
 */
async function assertTestDatabase(app: INestApplication): Promise<void> {
  const [row] = await app
    .get(DataSource)
    .query<{ name: string | null }[]>('SELECT DATABASE() AS name');
  if (!row?.name?.endsWith('_test')) {
    throw new Error(
      `Refusing to migrate or clear "${row?.name ?? '(none)'}": not a _test database`,
    );
  }
}

/** Runs pending migrations on a short-lived connection to the same database. */
async function runMigrations(app: INestApplication): Promise<void> {
  const appDataSource = app.get(DataSource);
  // The same connection settings as the app, but with the migrations and
  // no entities. (The cast is needed because DataSourceOptions is a union of
  // every database type.)
  const migratorOptions = {
    ...appDataSource.options,
    entities: [],
    migrations,
    migrationsTransactionMode: 'each',
  } as DataSourceOptions;
  const migrator = new DataSource(migratorOptions);
  await migrator.initialize();
  try {
    await migrator.runMigrations();
  } finally {
    await migrator.destroy();
  }
}
