/**
 * The core feature factories a kit builds its own features on, each carrying
 * the code the table runs for it.
 */
import {
  type AdaptTableFeature,
  type CardsImplementation,
  FEATURE_IMPLEMENTATIONS,
  FIND_IN_TABLE_IMPLEMENTATION,
  injectExportCsv,
  type SearchImplementation,
  selectionModel,
  tableExport,
} from "@adapttable/angular";
import { type ExportWriter, type FilterDef } from "@adapttable/core";
import {
  coreCards,
  coreExportCsv as neutralExportCsv,
  type CoreFeature,
  coreFilters as neutralFilters,
  coreFindInTable as neutralFindInTable,
  coreHeaderFilters as neutralHeaderFilters,
  coreSearch,
  FILTER_ENGINE,
  FILTER_ENGINE_IMPL,
  type FilterEngine,
  type FilterPanelOptions,
  type HeaderFilterOptions,
} from "@adapttable/core/binding";
import type { Type } from "@angular/core";

import { withFeatureCode } from "./featureCode";
import { withFeatureNotices } from "./features/featureNotices";
import { filtersViewFor } from "./filters/filtersModel";
import { createSearchField } from "./searchInput";

export type { FilterPanelOptions, HeaderFilterOptions };

/**
 * Rows as cards on a phone, drawn by a kit. A table draws cards, and the sort
 * choice beside them, only while a feature brings them.
 *
 * @param drawn - The kit's card list and sort choice.
 * @returns The feature.
 *
 * @public
 */
export function cardsFeature(drawn: CardsImplementation): AdaptTableFeature {
  return withFeatureCode<AdaptTableFeature, CardsImplementation>(
    coreCards(),
    FEATURE_IMPLEMENTATIONS.cards,
    drawn
  );
}

/**
 * The toolbar's search box, drawn by a kit. A table without it still answers a
 * search its host sets on the source.
 *
 * @param control - The kit's box, over `AdaptSearchHost`.
 * @returns The feature.
 *
 * @public
 */
export function searchFeature(
  control: SearchImplementation["control"]
): AdaptTableFeature {
  return withFeatureCode<AdaptTableFeature, SearchImplementation>(
    coreSearch(),
    FEATURE_IMPLEMENTATIONS.search,
    { field: createSearchField, control }
  );
}

/**
 * A feature that makes rows selectable, with the selection it runs on and the
 * kit's checkbox. A kit's `selection()` and `bulkActions()` are built with it.
 *
 * @param feature - The feature to extend.
 * @param checkbox - The kit's checkbox. It extends `AdaptSelectionCheckboxHost`.
 * @returns The extended feature.
 *
 * @public
 */
export function withSelectionCheckbox(
  feature: AdaptTableFeature,
  checkbox: Type<unknown>
): AdaptTableFeature {
  return withFeatureCode(
    withFeatureCode(feature, FEATURE_IMPLEMENTATIONS.selection, selectionModel),
    FEATURE_IMPLEMENTATIONS.selectionCheckbox,
    checkbox
  );
}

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
  return withFeatureCode(
    withFeatureCode(
      withFeatureNotices(neutralExportCsv<TRow>(options)),
      FEATURE_IMPLEMENTATIONS.exportCsv,
      injectExportCsv
    ),
    FEATURE_IMPLEMENTATIONS.tableExport,
    tableExport
  );
}

/** A filters feature with the engine it runs on and the view it is drawn from. */
function drawnFilters<TRow>(
  feature: CoreFeature<TRow>,
  engine: FilterEngine
): CoreFeature<TRow> {
  return withFeatureCode(
    withFeatureCode(feature, FILTER_ENGINE, engine),
    FEATURE_IMPLEMENTATIONS.filtersView,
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
  return withFeatureCode(
    neutralFindInTable(),
    FEATURE_IMPLEMENTATIONS.findInTable,
    FIND_IN_TABLE_IMPLEMENTATION
  );
}
