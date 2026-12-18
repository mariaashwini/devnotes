/**
 * e2e tests empty and rewrite tables, so they must never reach the
 * development database. Throws unless the database name ends in "_test"
 * (lowercase, exactly).
 */
export function assertTestDatabaseName(dbName: string | undefined): void {
  if (!dbName || !dbName.endsWith('_test')) {
    throw new Error(
      `Refusing to run e2e tests: DB_NAME is "${dbName || '(not set)'}", ` +
        'but it must end in "_test". Copy backend/.env.test.example to ' +
        'backend/.env.test, or set DB_NAME in the environment.',
    );
  }
}
