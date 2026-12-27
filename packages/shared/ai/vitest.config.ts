import { fileURLToPath } from "node:url";

import { mergeConfig } from "vitest/config";

import { sharedConfig } from "../../../vitest.shared.ts";

export default mergeConfig(sharedConfig, {
  resolve: {
    alias: {
      "@adapttable/ai/http": fileURLToPath(
        new URL("./src/http.ts", import.meta.url)
      ),
    },
  },
  test: {
    environment: "node",
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/__snapshots__/**"],
      thresholds: {
        statements: 98,
        branches: 95,
        functions: 99,
        lines: 99,
      },
    },
  },
});
