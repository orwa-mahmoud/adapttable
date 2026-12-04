/**
 * The core feature factories a kit builds its own features on, each carrying
 * the code the table runs for it.
 */
import {
  FEATURE_IMPLEMENTATIONS,
  FIND_IN_TABLE_IMPLEMENTATION,
  injectExportCsv,
  withFeatureImplementation,
} from "@adapttable/angular";
import {
  type ExportWriter,
  type FilterDef,
  type FilterTypeSpec,
} from "@adapttable/core";
import {
  coreExportCsv as neutralExportCsv,
  type CoreFeature,
  coreFilters as neutralFilters,
  coreFindInTable as neutralFindInTable,
  coreHeaderFilters as neutralHeaderFilters,
  FILTER_ENGINE,
  FILTER_ENGINE_IMPL,
  filterEngineForWidgets,
  type FilterPanelOptions,
  type HeaderFilterOptions,
} from "@adapttable/core/binding";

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

/**
 * The filter panel, declarative or a binding's own form.
 *
 * @typeParam TPanel - A binding's own filter form, when it accepts one.
 * @param defs - The filter definitions.
 * @param options - Panel options.
 * @param widgets - When set, the engine holds only the types these widgets
 *   carry. Omitted, the feature keeps the complete engine.
 * @returns The feature.
 *
 * @public
 */
export function coreFilters<TRow, TPanel = never>(
  defs: readonly FilterDef<TRow>[] | TPanel,
  options?: FilterPanelOptions,
  widgets?: readonly { readonly specs?: readonly FilterTypeSpec[] }[]
): CoreFeature<TRow> {
  return withFeatureImplementation(
    neutralFilters<TRow, TPanel>(defs, options),
    FILTER_ENGINE,
    widgets ? filterEngineForWidgets(widgets) : FILTER_ENGINE_IMPL
  );
}

/**
 * A filter control under each column header.
 *
 * @returns The feature.
 *
 * @public
 */
export function coreHeaderFilters(options?: HeaderFilterOptions): CoreFeature {
  return withFeatureImplementation(
    neutralHeaderFilters(options),
    FILTER_ENGINE,
    FILTER_ENGINE_IMPL
  );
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
