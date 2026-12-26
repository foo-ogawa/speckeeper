import { defineConfig } from 'vitest/config';

// @implements TESTABILITY-011, TESTABILITY-012, TESTABILITY-015
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    globalSetup: ['test/support/global-setup.ts'],
    include: ['test/**/*.test.ts'],
    exclude: ['test/bundle/**', '**/node_modules/**'],
    pool: 'forks',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.d.ts', 'src/**/index.ts'],
    },
  },
});
