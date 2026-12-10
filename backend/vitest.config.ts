import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Lets tests resolve path aliases from tsconfig.json "paths". The project
  // declares none yet; `nest g library` would add some.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
  },
});
