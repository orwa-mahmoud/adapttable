import { fileURLToPath } from "node:url";

import { defineConfig } from "tsdown";

import {
  devWarningPlugins,
  type Flavor,
  FLAVORS,
} from "../../../scripts/dev-build.mjs";

const SOURCE_DIR = fileURLToPath(new URL("src/", import.meta.url));

const library = (flavor: Flavor) =>
  defineConfig({
    outDir: flavor.outDir,
    entry: [
      "src/index.ts",
      "src/adapter.ts",
      "src/adapterImpl.ts",
      "src/adapter/grouping-panel.ts",
      "src/adapter/grouping-mount.ts",
      "src/adapter/headless-rows.ts",
      "src/adapter/row-reorder.ts",
      "src/tree/nestedTable.ts",
      "src/features/windowLoader.ts",
      "src/features.ts",
      "src/formula.ts",
      "src/pivot.ts",
      "src/stream.ts",
      "src/sparkline.ts",
      "src/pdf.ts",
      "src/xlsx.ts",
    ],
    platform: "neutral",
    format: ["esm", "cjs"],
    tsconfig: "./tsconfig.build.json",
    // Both builds share the production build's declarations.
    dts: flavor.production ? { vue: true } : false,
    sourcemap: true,
    clean: flavor.production,
    treeshake: true,
    deps: {
      neverBundle: ["vue", "@adapttable/core", /^@adapttable\/vue(?:\/.*)?$/],
    },
    // The row window stays in its own chunk. A shared chunk that the features
    // entry also imports statically puts the virtualizer in every feature's
    // first load.
    inputOptions: {
      preserveEntrySignatures: "allow-extension",
    },
    outputOptions: {
      codeSplitting: {
        includeDependenciesRecursively: false,
        groups: [
          {
            name: "range-filter",
            test: /[\\/]useRangeFilter\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            name: "boolean-filter",
            test: /[\\/]useBooleanFilter\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            name: "window-loader",
            test: /[\\/](specialized[\\/](virtualize|virtualRowRefs)|features[\\/]windowLoader)\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            // The features entry re-exports the factory through this module.
            // It has to stay its own chunk: inlining it back into the entry
            // makes that entry import the window chunk, and a consumer then
            // keeps the chunk in the first load.
            name: "virtualize-export",
            test: /[\\/]specialized[\\/]virtualizeExport\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            // Asked for on demand by a table whose features leave it out, and
            // imported by the entries that select rows. In a shared chunk it
            // would hold that chunk's other modules in every first load.
            name: "row-selection",
            test: /[\\/]selection[\\/](selection|selectionFeature)\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            name: "headless-rows-model",
            // With the tree and detail controls only its rows draw.
            test: /[\\/](rows[\\/]headlessRowsModel|hierarchy[\\/]rowControls)\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            name: "feature-notice",
            test: /[\\/]features[\\/]featureNotices\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            name: "grouping-panel-surface",
            test: /[\\/]specialized[\\/]groupingPanel\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            name: "row-reorder-surface",
            test: /[\\/]specialized[\\/]rowReorder\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
        ],
      },
    },
    outExtensions: ({ format }) => ({
      js: format === "es" ? ".js" : ".cjs",
      dts: format === "es" ? ".d.ts" : ".d.cts",
    }),
    plugins: devWarningPlugins(flavor, SOURCE_DIR),
  });

export default FLAVORS.map(library);
