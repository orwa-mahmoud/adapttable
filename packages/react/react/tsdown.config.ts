import { fileURLToPath } from "node:url";

import { babel } from "@rollup/plugin-babel";
import { defineConfig } from "tsdown";

import {
  devWarningPlugins,
  type Flavor,
  FLAVORS,
} from "../../../scripts/dev-build.mjs";

const SOURCE_DIR = fileURLToPath(new URL("src/", import.meta.url));

const library = (flavor: Flavor) =>
  defineConfig({
    banner: { js: '"use client";' },
    outDir: flavor.outDir,
    entry: [
      "src/index.ts",
      "src/adapter.ts",
      "src/windowPublic.ts",
      "src/features.ts",
      "src/formula.ts",
      "src/pivot.ts",
      "src/stream.ts",
      "src/sparkline.ts",
      "src/pdf.ts",
      "src/xlsx.ts",
    ],
    format: ["esm", "cjs"],
    tsconfig: "./tsconfig.build.json",
    // Both builds share the production build's declarations.
    dts: flavor.production ? { eager: true } : false,
    sourcemap: true,
    clean: flavor.production,
    treeshake: true,
    outExtensions: ({ format }) => ({
      js: format === "es" ? ".js" : ".cjs",
      dts: format === "es" ? ".d.ts" : ".d.cts",
    }),
    deps: {
      neverBundle: [
        "react",
        "react-dom",
        "@adapttable/core",
        "@adapttable/react",
      ],
    },
    // The row-window implementation is loaded on demand. It must stay in its
    // own chunk: a shared chunk that the shell also imports statically would
    // put the virtualizer in every table's first load.
    inputOptions: {
      preserveEntrySignatures: "allow-extension",
      external: ["@adapttable/react/window"],
    },
    outputOptions: {
      codeSplitting: {
        includeDependenciesRecursively: false,
        groups: [
          {
            name: "window-loader",
            test: /[\\/](virtualize|useTableVirtualization|useVirtualChromeBodyData|measureRowPair)\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            // The features entry re-exports the factory through this module.
            // It has to stay its own chunk: inlining it back into the entry
            // makes that entry import the window chunk, and a consumer then
            // keeps the chunk in the first load.
            name: "virtualize-export",
            test: /[\\/](virtualizeExport|measureRowPairExport)\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            // Published window values. Own chunk so the adapter can drop it
            // without importing the loader the shell fetches on demand.
            name: "window-forwards",
            test: /[\\/]windowForwards\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
          {
            // Column windowing is a hook the shell does not call. Its own
            // chunk keeps it out of the row-window loader, which the adapter
            // must not import up front.
            name: "column-window",
            test: /[\\/]useColumnWindow\.[cm]?[jt]sx?$/,
            includeDependenciesRecursively: false,
          },
        ],
      },
    },
    plugins: [
      ...devWarningPlugins(flavor, SOURCE_DIR),
      babel({
        babelHelpers: "bundled",
        extensions: [".ts", ".tsx"],
        // The compiler runtime pays for itself on the data hooks. The kit
        // and layout modules are already written by hand, and compiling
        // them made the plain table larger.
        exclude: [/[\\/]src[\\/]kit[\\/]/, /[\\/]src[\\/]layout[\\/]/],
        presets: ["@babel/preset-typescript"],
        plugins: [["babel-plugin-react-compiler", { target: "18" }]],
      }),
    ],
  });

export default FLAVORS.map(library);
