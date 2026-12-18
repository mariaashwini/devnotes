import { assertTestDatabaseName } from './helpers/test-db-guard.js';

// The guard in setup-e2e.ts. It needs no database, but it lives with the
// e2e tests because it protects them.
describe('assertTestDatabaseName', () => {
  it('refuses a missing, empty or non-test database name', () => {
    const refused = [undefined, '', 'devnotes', 'devnotes_test_backup', 'devnotes_TEST'];

    for (const dbName of refused) {
      expect(() => assertTestDatabaseName(dbName)).toThrow('Refusing to run e2e tests');
    }
  });

  it('accepts a name that ends in _test', () => {
    expect(() => assertTestDatabaseName('devnotes_test')).not.toThrow();
  });
});
