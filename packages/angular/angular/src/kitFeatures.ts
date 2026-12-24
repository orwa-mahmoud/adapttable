/**
 * The core feature factories a kit builds its own features on, each carrying
 * the code the table runs for it.
 */
import {
  FEATURE_IMPLEMENTATIONS,
  FIND_IN_TABLE_IMPLEMENTATION,
  injectDensity,
  injectExportCsv,
  injectFullscreen,
  withFeatureImplementation,
} from "@adapttable/angular";
import { type ExportWriter, type FilterDef } from "@adapttable/core";
import {
  coreDensityChooser as neutralDensityChooser,
  coreExportCsv as neutralExportCsv,
  type CoreFeature,
  coreFilters as neutralFilters,
  coreFindInTable as neutralFindInTable,
  coreFullscreen as neutralFullscreen,
  coreHeaderFilters as neutralHeaderFilters,
  FILTER_ENGINE,
  FILTER_ENGINE_IMPL,
  type FilterEngine,
  type FilterPanelOptions,
  type HeaderFilterOptions,
} from "@adapttable/core/binding";

import { withFeatureModel } from "./featureModels";
import { filtersViewFor } from "./filters/filtersModel";

export type { FilterPanelOptions, HeaderFilterOptions };

/**
 * CSV export; a custom `writer` registers on the host.
 *
 * @param options - `true`, or the export's scope, columns, filename and writer.
 * @returns The feature.
 *
 * @public
 */
export function coreExportCsv<TRow>(
  options: boolean | { readonly writer?: ExportWriter } = true
): CoreFeature<TRow> {
  return withFeatureImplementation(
    neutralExportCsv<TRow>(options),
    FEATURE_IMPLEMENTATIONS.exportCsv,
    injectExportCsv
  );
}

/** A filters feature with the engine it runs on and the view it is drawn from. */
function drawnFilters<TRow>(
  feature: CoreFeature<TRow>,
  engine: FilterEngine
): CoreFeature<TRow> {
  return withFeatureModel(
    withFeatureImplementation(feature, FILTER_ENGINE, engine),
    "filtersView",
    filtersViewFor
  );
}

/**
 * The filter panel on `engine`. `coreFilters` passes the complete registry.
 * `filtersDeclared` passes the engine built from the types a table declares.
 *
 * @param engine - The filter engine the table runs.
 * @returns The feature factory.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function coreFiltersOn<TRow, TPanel = never>(
  engine: FilterEngine
): (
  defs: readonly FilterDef<TRow>[] | TPanel,
  options?: FilterPanelOptions
) => CoreFeature<TRow> {
  return (defs, options) =>
    drawnFilters(neutralFilters<TRow, TPanel>(defs, options), engine);
}

/**
 * The filter panel, declarative or a binding's own form.
 *
 * @typeParam TPanel - A binding's own filter form, when it accepts one.
 * @param defs - The filter definitions.
 * @param options - Panel options.
 * @returns The feature. The built-in registry stays complete. Widgets draw
 *   fields; they do not choose the engine.
 *
 * @public
 */
export function coreFilters<TRow, TPanel = never>(
  defs: readonly FilterDef<TRow>[] | TPanel,
  options?: FilterPanelOptions
): CoreFeature<TRow> {
  return coreFiltersOn<TRow, TPanel>(FILTER_ENGINE_IMPL)(defs, options);
}

/**
 * A filter control under each column header.
 *
 * @returns The feature.
 *
 * @public
 */
export function coreHeaderFilters(options?: HeaderFilterOptions): CoreFeature {
  return drawnFilters(neutralHeaderFilters(options), FILTER_ENGINE_IMPL);
}

/**
 * The find bar.
 *
 * @returns The feature.
 *
 * @public
 */
export function coreFindInTable(): CoreFeature {
  return withFeatureImplementation(
    neutralFindInTable(),
    FEATURE_IMPLEMENTATIONS.findInTable,
    FIND_IN_TABLE_IMPLEMENTATION
  );
}

/**
 * The row-density chooser, with the density it keeps in the URL.
 *
 * @returns The feature.
 *
 * @public
 */
export function coreDensityChooser(): CoreFeature {
  return withFeatureImplementation(
    neutralDensityChooser(),
    FEATURE_IMPLEMENTATIONS.density,
    injectDensity
  );
}

/**
 * The fullscreen toggle.
 *
 * @returns The feature.
 *
 * @public
 */
export function coreFullscreen(): CoreFeature {
  return withFeatureImplementation(
    neutralFullscreen(),
    FEATURE_IMPLEMENTATIONS.fullscreen,
    injectFullscreen
  );
}
