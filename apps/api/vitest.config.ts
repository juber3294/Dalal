import path from "node:path";
import dotenv from "dotenv";
import { defineConfig } from "vitest/config";

dotenv.config({ path: path.resolve(__dirname, ".env.test") });

export default defineConfig({
  test: {
    environment: "node",
    // Financial/idempotency tests share seeded rows and rely on row-level locking semantics;
    // running test files in parallel would make them flaky for reasons unrelated to real bugs.
    fileParallelism: false,
    globalSetup: ["./tests/global-setup.ts"],
    testTimeout: 20_000,
    hookTimeout: 30_000,
    env: process.env as Record<string, string>
  }
});
