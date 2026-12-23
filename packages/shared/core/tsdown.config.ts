import { fileURLToPath } from "node:url";

import { defineConfig, type TsdownPlugin, type UserConfig } from "tsdown";

import {
  DEVELOPMENT,
  devWarningPlugins,
  type Flavor,
  PRODUCTION,
} from "../../../scripts/dev-build.mjs";
import { onDemandFile } from "../../../scripts/on-demand-file.mjs";

const SOURCE_DIR = fileURLToPath(new URL("src/", import.meta.url));

function flavorPlugins(flavor: Flavor): TsdownPlugin[] {
  return devWarningPlugins(flavor, SOURCE_DIR);
}

/**
 * The engine's module, and the one file that loads it on demand.
 *
 * Every table holds a server tier, and a module both chunks of a bundle import
 * statically cannot move into a lazy chunk. So the engine ships as a file of
 * its own with its dependencies inside it, and the loader's dynamic import
 * points at that file instead of at the shared module graph. Importing the
 * few helpers it shares with the base table from the package entry instead
 * costs more than the copy: the entry chunk then has to export them.
 */
const ENGINE_SOURCE = "src/source/serverSource.ts";
const serverEnginePlugin = () =>
  onDemandFile({
    loader: /[\\/]source[\\/]lazyServerSource\.ts$/,
    source: "./serverSource",
    target: "#server-engine",
  });

const outExtensions: UserConfig["outExtensions"] = ({ format }) => ({
  js: format === "es" ? ".js" : ".cjs",
  dts: format === "es" ? ".d.ts" : ".d.cts",
});

/**
 * Declaration emit only. A group that opts out of its dependencies requires
 * `allow-extension`, and that mode publishes chunk-local names from a
 * declaration entry. The declaration build drops those groups and keeps each
 * entry's own exports. The runtime config does not read this.
 */
export const declarationEntry = {
  preserveEntrySignatures: "strict" as const,
  dropOptOutGroups: true,
};

const library = (flavor: Flavor) =>
  defineConfig({
    tsconfig: "./tsconfig.build.json",
    outDir: flavor.outDir,
    entry: [
      "src/index.ts",
      "src/binding.ts",
      "src/xlsx.ts",
      "src/pdf.ts",
      "src/pivot.ts",
      "src/formula.ts",
      "src/stream.ts",
      "src/query.ts",
      "src/conformance.ts",
      "src/engine.ts",
      "src/grouping.ts",
      "src/editing.ts",
      "src/selection.ts",
      "src/locale.ts",
      "src/incrementalFlat.ts",
      "src/export.ts",
    ],
    format: ["esm", "cjs"],
    // Both builds share the production build's declarations.
    dts: flavor.production ? { eager: true } : false,
    sourcemap: true,
    // The production build runs first and clears `dist/`, the development
    // build's folder included.
    clean: flavor.production,
    treeshake: true,
    // The window-math group opts out of pulling its dependencies into the
    // chunk. Rolldown then requires this signature mode for the runtime build.
    // `declarationEntry` below is the declaration build's own setting.
    inputOptions: {
      preserveEntrySignatures: "allow-extension",
    },
    // One chunk per label group, so a table that reads the base strings does
    // not import every feature's strings with them. CommonJS loads the server
    // engine's CommonJS file with `require`.
    outputOptions: {
      codeSplitting: {
        groups: [
          {
            name: (id) => {
              const group = /labelGroups[\\/](\w+)\.ts$/.exec(id);
              return group ? `labels-${group[1]}` : null;
            },
            test: /labelGroups[\\/]\w+\.ts$/,
          },
          {
            // What only a windowed body runs: its arithmetic, its measuring and
            // print observation. The bindings load the window on demand, and a
            // module that a first load also reads would hold all of this there.
            name: "window-math",
            test: /[\\/]virtual[\\/](windowMath|nativePrint|cardLines|cardGridReader|rowMeasurement)\.ts$/,
            includeDependenciesRecursively: false,
          },
          {
            // What the window reads and a first load reads too.
            name: "card-grid",
            test: /[\\/](layout[\\/]cardGrid|focus[\\/]itemsPerLine)\.ts$/,
            includeDependenciesRecursively: false,
          },
          {
            // A binding may load the assembled desktop body on demand.
            name: "body-slots",
            test: /[\\/]layout[\\/]desktopBodySlots\.ts$/,
            includeDependenciesRecursively: false,
          },
          {
            name: "extra-rows",
            test: /[\\/]rows[\\/]extraRows\.ts$/,
            includeDependenciesRecursively: false,
          },
        ],
      },
      dynamicImportInCjs: false,
    },
    outExtensions,
    plugins: [serverEnginePlugin(), ...flavorPlugins(flavor)],
  });

const serverEngine = (flavor: Flavor) =>
  defineConfig({
    tsconfig: "./tsconfig.build.json",
    outDir: flavor.outDir,
    entry: { serverEngine: ENGINE_SOURCE },
    format: ["esm", "cjs"],
    dts: false,
    sourcemap: true,
    // The library build writes the rest of `dist/` first.
    clean: false,
    treeshake: true,
    outputOptions: { codeSplitting: false },
    outExtensions,
    plugins: flavorPlugins(flavor),
  });

/**
 * The window's file. A bundler places whole files, and the package's other
 * entries re-export these modules, so a shared one would stay in every
 * table's first load. This one holds its dependencies. It raises no
 * development warning, so there is none to strip.
 */
const windowFile = (flavor: Flavor) =>
  defineConfig({
    tsconfig: "./tsconfig.build.json",
    outDir: flavor.outDir,
    entry: { window: "src/window.ts" },
    format: ["esm", "cjs"],
    dts: flavor.production ? { eager: true } : false,
    sourcemap: true,
    // The library build writes the rest of `dist/` first.
    clean: false,
    treeshake: true,
    outputOptions: { codeSplitting: false },
    outExtensions,
  });

export default [
  library(PRODUCTION),
  library(DEVELOPMENT),
  serverEngine(PRODUCTION),
  serverEngine(DEVELOPMENT),
  windowFile(PRODUCTION),
  windowFile(DEVELOPMENT),
];
