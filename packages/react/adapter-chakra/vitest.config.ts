import { mergeConfig } from "vitest/config";

import { sharedConfig } from "../../../vitest.shared.ts";

export default mergeConfig(sharedConfig, {
  test: {
    setupFiles: ["./vitest.setup.ts"],
    coverage: {
      exclude: ["src/test-utils.tsx"],
      thresholds: {
        statements: 99,
        branches: 94,
        functions: 99,
        lines: 99,
      },
    },
  },
});
