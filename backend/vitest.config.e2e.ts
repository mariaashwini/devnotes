import { existsSync, readFileSync } from 'node:fs';
import dotenv from 'dotenv';
import { defineConfig } from 'vitest/config';

// e2e tests use their own database. Values in .env.test (git-ignored; copy
// .env.test.example) override .env, because @nestjs/config lets variables
// already in process.env win. In CI the workflow sets them instead.
const envTestPath = new URL('./.env.test', import.meta.url);
const testEnv = existsSync(envTestPath)
  ? dotenv.parse(readFileSync(envTestPath))
  : {};

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: testEnv,
    // Refuses to run unless DB_NAME ends in _test.
    setupFiles: ['./test/setup-e2e.ts'],
    // All files share one database and empty it before each test, so they
    // must run one at a time, not in parallel.
    fileParallelism: false,
    // bcrypt at cost 12 takes ~0.25 s per hash; suites register many users.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
