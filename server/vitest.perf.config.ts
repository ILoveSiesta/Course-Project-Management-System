import { defineConfig } from "vitest/config";
import { resolveTestDatabaseUrl } from "./tests/support/test-db.js";

// NFR-10 performance run (F-11 contract §2.4): `npm run test:perf`. Kept out of `npm test` because timing on
// shared CI runners is not stable. Uses the same separate test database as the other server tests.
const testDatabaseUrl = resolveTestDatabaseUrl();

export default defineConfig({
  test: {
    include: ["tests/perf/**/*.perf.test.ts"],
    env: {
      DATABASE_URL: testDatabaseUrl,
      SEED_DEMO_PASSWORD: process.env.SEED_DEMO_PASSWORD || "test-only-demo-password",
    },
    globalSetup: ["./tests/support/global-setup.ts"],
    fileParallelism: false,
    testTimeout: 180_000,
    hookTimeout: 180_000,
  },
});
