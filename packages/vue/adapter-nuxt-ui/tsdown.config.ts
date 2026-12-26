import { defineConfig } from "tsdown";
import Vue from "unplugin-vue/rolldown";

/** A module of Nuxt UI's own `.vue` files, and the name it is required under. */
const REQUIRED_COMPONENT =
  /\b(?:let|const|var) ([\w$]+) = require\("[^"]+\.vue"\)/g;

/**
 * Read the default export of Nuxt UI's `.vue` files in the CommonJS build.
 *
 * A TypeScript file of this ES-module package gets Node's reading of a
 * required module, whose default is the module itself. Only a bundler can
 * require a `.vue` file, and it hands over the ES module, so the default is
 * the component. The flag is changed in place: the source map stays right.
 */
const componentDefaults = {
  name: "component-defaults",
  renderChunk(code: string, _chunk: unknown, { format }: { format: string }) {
    if (format !== "cjs") return null;
    const names = [...code.matchAll(REQUIRED_COMPONENT)].flatMap(
      ([, name]) => name ?? []
    );
    return names.reduce<string>(
      (text, name) =>
        text.replaceAll(`__toESM(${name}, 1)`, `__toESM(${name}, 0)`),
      code
    );
  },
};

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/density.ts",
    "src/fullscreen.ts",
    "src/filters.ts",
    "src/filtering.ts",
    "src/editing.ts",
    "src/batch-editing.ts",
    "src/column-menu.ts",
    "src/column-layout.ts",
    "src/cell-span.ts",
    "src/column-groups.ts",
    "src/extra-rows.ts",
    "src/cards.ts",
    "src/search.ts",
    "src/url-state.ts",
    "src/fit-columns.ts",
    "src/multi-sort.ts",
    "src/nested-table.ts",
    "src/pinned-summary-rows.ts",
    "src/resizable-columns.ts",
    "src/row-actions.ts",
    "src/row-appearance.ts",
    "src/row-pinning.ts",
    "src/columns.ts",
    "src/rows.ts",
    "src/row-detail.ts",
    "src/tree.ts",
    "src/grouping.ts",
    "src/header-filters.ts",
    "src/cell-navigation.ts",
    "src/find-in-table.ts",
    "src/status-bar.ts",
    "src/preset.ts",
    "src/selection.ts",
    "src/selection-stats.ts",
    "src/virtualize.ts",
    "src/bulk-actions.ts",
    "src/print.ts",
    "src/export.ts",
    "src/export-pdf.ts",
    "src/export-xlsx.ts",
    "src/grouping-panel.ts",
    "src/command-palette.ts",
    "src/context-menu.ts",
    "src/saved-views.ts",
    "src/side-panel.ts",
    "src/row-reorder.ts",
    "src/column-selection.ts",
    "src/pivot.ts",
    "src/assistant.ts",
  ],
  platform: "neutral",
  format: ["esm", "cjs"],
  tsconfig: "./tsconfig.build.json",
  plugins: [Vue({ isProduction: true }), componentDefaults],
  css: { fileName: "styles.css", splitting: false, inject: false },
  dts: { vue: true },
  sourcemap: true,
  clean: true,
  treeshake: true,
  deps: {
    neverBundle: ["vue", /^@adapttable\/vue(?:\/.*)?$/, /^@nuxt\/ui(?:\/.*)?$/],
  },
  outExtensions: ({ format }) => ({
    js: format === "es" ? ".js" : ".cjs",
    dts: format === "es" ? ".d.ts" : ".d.cts",
  }),
});
