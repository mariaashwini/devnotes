// Runs before every e2e test file: refuses to run unless DB_NAME ends in _test.
import { assertTestDatabaseName } from './helpers/test-db-guard.js';

assertTestDatabaseName(process.env.DB_NAME);
