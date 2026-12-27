import { readdirSync } from "node:fs";
import { basename } from "node:path";

import { defineConfig } from "tsdown";

/**
 * Each bundled language is its own entry, `@adapttable/i18n/locales/<tag>`.
 * Its two halves are files of their own beside it, `table/<tag>` and
 * `assistant/<tag>`, which the on-demand loaders import by name: a table
 * fetches one file for its strings, and the assistant's only with the
 * assistant.
 */
const languageEntries = Object.fromEntries(
  ["locales", "table", "assistant"].flatMap((folder) =>
    readdirSync(`src/${folder}`)
      .filter((file) => file.endsWith(".ts") && !file.includes(".test."))
      .map((file) => [
        `${folder}/${basename(file, ".ts")}`,
        `src/${folder}/${file}`,
      ])
  )
);

export default defineConfig({
  entry: {
    index: "src/index.ts",
    catalog: "src/catalog.ts",
    "table-labels": "src/table-labels.ts",
    "assistant-labels": "src/assistant-labels.ts",
    ...languageEntries,
  },
  format: ["esm", "cjs"],
  // The published declarations come from `src` alone. The package's own
  // tsconfig also covers its vitest and tsdown configs so typecheck sees
  // them, and pulling those into the dts program makes it emit a stray
  // declaration beside the root's vitest.shared.ts.
  tsconfig: "./tsconfig.build.json",
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  outExtensions: ({ format }) => ({
    js: format === "es" ? ".js" : ".cjs",
    dts: format === "es" ? ".d.ts" : ".d.cts",
  }),
  deps: {
    neverBundle: [/^@adapttable\/core(?:\/locale)?$/],
    // The English preset owns its label groups in the emitted locale chunk.
    alwaysBundle: [/^@adapttable\/core\/binding$/],
  },
});
