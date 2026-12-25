// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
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
        replacement: path.resolve(packageDir, "$1/index.ts"),
      },
      {
        find: /^@adapttable\/angular$/,
        replacement: path.resolve(packageDir, "../angular/src/index.ts"),
      },
      {
        find: /^@adapttable\/angular\/(features|adapter|pdf|xlsx)$/,
        replacement: path.resolve(packageDir, "../angular/src/$1.ts"),
      },
      {
        find: /^@adapttable\/angular\/virtualize$/,
        replacement: path.resolve(
          packageDir,
          "../angular/src/virtualizePublic.ts"
        ),
      },
      {
        find: /^@adapttable\/angular\/window$/,
        replacement: path.resolve(packageDir, "../angular/src/windowPublic.ts"),
      },
      {
        find: /^@adapttable\/angular\/(.+)$/,
        replacement: path.resolve(packageDir, "../angular/$1/index.ts"),
      },
      {
        find: /^@adapttable\/ngx-bootstrap$/,
        replacement: path.resolve(packageDir, "src/index.ts"),
      },
      {
        find: /^@adapttable\/ngx-bootstrap\/(.+)$/,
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
    env: { ADAPTER_PACKAGE_DIR: packageDir },
    globals: true,
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: [
      "src/**/*.test.ts",
      "row-reorder/**/*.test.ts",
      "assistant/**/*.test.ts",
    ],
    // Server rendering runs in Node without the browser testing platform.
    exclude: ["src/**/*.ssr.test.ts"],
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
        "assistant/**/*.ts",
        "cell-span/**/*.ts",
        "extra-rows/**/*.ts",
        "row-appearance/**/*.ts",
        "src/**/*.ts",
        "batch-editing/**/*.ts",
        "bulk-actions/**/*.ts",
        "cards/**/*.ts",
        "cell-navigation/**/*.ts",
        "column-groups/**/*.ts",
        "column-menu/**/*.ts",
        "column-layout/**/*.ts",
        "column-selection/**/*.ts",
        "command-palette/**/*.ts",
        "context-menu/**/*.ts",
        "density/**/*.ts",
        "editing/**/*.ts",
        "export/**/*.ts",
        "find-in-table/**/*.ts",
        "filters/**/*.ts",
        "filtering/**/*.ts",
        "fit-columns/**/*.ts",
        "fullscreen/**/*.ts",
        "grouping/**/*.ts",
        "grouping-panel/**/*.ts",
        "header-filters/**/*.ts",
        "multi-sort/**/*.ts",
        "nested-table/**/*.ts",
        "pinned-summary-rows/**/*.ts",
        "pivot/**/*.ts",
        "print/**/*.ts",
        "resizable-columns/**/*.ts",
        "row-actions/**/*.ts",
        "row-detail/**/*.ts",
        "row-pinning/**/*.ts",
        "row-reorder/**/*.ts",
        "saved-views/**/*.ts",
        "search/**/*.ts",
        "selection-stats/**/*.ts",
        "side-panel/**/*.ts",
        "status-bar/**/*.ts",
        "tree/**/*.ts",
        "url-state/**/*.ts",
        "virtualize/**/*.ts",
      ],
      exclude: [
        "assistant/**/*.test.ts",
        "src/**/*.test.ts",
        "src/**/index.ts",
        "row-reorder/**/*.test.ts",
      ],
      thresholds: {
        statements: 98,
        branches: 90,
        functions: 97,
        lines: 98,
      },
    },
  },
});
