import path from "node:path";
import { fileURLToPath } from "node:url";

import angular from "@analogjs/vite-plugin-angular";
import { defineConfig } from "vitest/config";

import {
  VITEST_TEST_TIMEOUT,
  vitestFileParallelism,
  vitestMaxWorkers,
} from "../../../scripts/vitest-workers.mjs";

const packageDir = path.dirname(fileURLToPath(import.meta.url));

// The shared config carries the React plugin; an Angular package compiles
// with Angular's own compiler instead, so it keeps the shared runner settings
// and coverage floors but not the plugins.
export default defineConfig({
  plugins: [angular({ tsconfig: path.join(packageDir, "tsconfig.spec.json") })],
  resolve: {
    alias: [
      {
        find: /^kit-under-test\/(.+)$/,
        replacement: path.resolve(
          packageDir,
          "../adapter-angular-unstyled/$1/index.ts"
        ),
      },
      // The shared shell's integration contracts use native reference-kit
      // slots, with its feature entries resolving to the same binding source.
      {
        find: /^@adapttable\/angular-unstyled$/,
        replacement: path.resolve(
          packageDir,
          "../adapter-angular-unstyled/src/index.ts"
        ),
      },
      {
        find: /^@adapttable\/angular-unstyled\/(.+)$/,
        replacement: path.resolve(
          packageDir,
          "../adapter-angular-unstyled/$1/index.ts"
        ),
      },
      // The router entry reaches the primary entry by package name, as
      // ng-packagr requires; tests resolve it to source.
      {
        find: /^@adapttable\/angular$/,
        replacement: path.resolve(packageDir, "src/index.ts"),
      },
      {
        find: /^@adapttable\/angular\/(features|adapter|pdf|xlsx)$/,
        replacement: path.resolve(packageDir, "src/$1.ts"),
      },
      {
        find: /^@adapttable\/angular\/virtualize$/,
        replacement: path.resolve(packageDir, "src/virtualizePublic.ts"),
      },
      {
        find: /^@adapttable\/angular\/window$/,
        replacement: path.resolve(packageDir, "src/windowPublic.ts"),
      },
      {
        find: /^@adapttable\/angular\/(.+)$/,
        replacement: path.resolve(packageDir, "$1/index.ts"),
      },
      {
        find: /^@adapttable\/core$/,
        replacement: path.resolve(packageDir, "../../shared/core/src/index.ts"),
      },
      {
        find: /^@adapttable\/core\/(.+)$/,
        replacement: path.resolve(packageDir, "../../shared/core/src/$1.ts"),
      },
    ],
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: [
      "src/**/*.test.ts",
      "features/**/*.test.ts",
      "adapter/**/*.test.ts",
      "router/**/*.test.ts",
      "stream/**/*.test.ts",
      "formula/**/*.test.ts",
      "pivot/**/*.test.ts",
      "sparkline/**/*.test.ts",
      "../adapter-angular-unstyled/src/**/*.test.ts",
    ],
    // The reference kit's server contracts use their separate Node runner.
    exclude: ["../adapter-angular-unstyled/src/**/*.ssr.test.ts"],
    clearMocks: true,
    restoreMocks: true,
    pool: "threads",
    fileParallelism: vitestFileParallelism(),
    maxWorkers: vitestMaxWorkers(),
    testTimeout: VITEST_TEST_TIMEOUT,
    coverage: {
      provider: "istanbul",
      reporter: ["text", "lcov", "html"],
      include: [
        "src/**/*.ts",
        "features/**/*.ts",
        "adapter/**/*.ts",
        "router/**/*.ts",
        "stream/**/*.ts",
        "formula/**/*.ts",
        "pivot/**/*.ts",
        "sparkline/**/*.ts",
      ],
      exclude: [
        "src/**/*.test.ts",
        "src/**/index.ts",
        "features/**/*.test.ts",
        "features/index.ts",
        "adapter/**/*.test.ts",
        "adapter/index.ts",
        "router/**/*.test.ts",
        "router/index.ts",
        "stream/**/*.test.ts",
        "stream/index.ts",
        "formula/**/*.test.ts",
        "formula/index.ts",
        "pivot/**/*.test.ts",
        "pivot/index.ts",
        "sparkline/**/*.test.ts",
        "sparkline/index.ts",
      ],
      thresholds: {
        statements: 98,
        branches: 92,
        functions: 98,
        lines: 99,
      },
    },
  },
});
