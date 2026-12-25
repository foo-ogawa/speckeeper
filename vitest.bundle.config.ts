import { defineConfig } from "vitest/config";

// @implements DEPLOYABILITY-011, TESTABILITY-015
export default defineConfig({
  test: {
    globalSetup: ["test/support/global-setup.ts"],
    include: ["test/bundle/**/*.test.ts"],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
