/**
 * The call signatures a kit's feature entries share: each entry adds the kit's
 * controls to a binding factory and keeps that factory's own form.
 */
import type {
  BulkAction,
  CellEditHandler,
  FilterDef,
  RowReorderHandler,
  RowReorderOptions,
} from "@adapttable/core";
import {
  type CoreEditingFamilyFactories,
  type CoreFilteringFamilyFactories,
  type CoreStandardFeatureFactories,
  editingFamilyList,
  filteringFamilyList,
  type NoCall,
  standardFeatureList,
  type UrlStateOptions,
} from "@adapttable/core/binding";
import type { MaybeRefOrGetter } from "vue";

import type { EditingOptions } from "../editing";
import type { TableEditingOptions } from "../editing/editingModels";
import type { UseSavedViewsOptions } from "../url/useSavedViews";
import type {
  RowTypedFeatureList,
  StaticTableFeature,
  TableFeature,
} from "./tableFeature";

/** Cell editing with a kit's editors. @public */
export type EditingFactory = <TRow>(
  onCellEdit: CellEditHandler<TRow>,
  extras?: EditingOptions<TRow>
) => TableFeature<TRow>;

/** Row editing with a kit's editors and its Save and Cancel. @public */
export type RowEditingFactory = <TRow>(
  onRowEdit: NonNullable<TableEditingOptions<TRow>["onRowEdit"]>,
  extras?: EditingOptions<TRow>
) => TableFeature<TRow>;

/** Batch editing with a kit's editors and its bar. @public */
export type BatchEditingFactory = <TRow>(
  onBatchEdit: NonNullable<TableEditingOptions<TRow>["onBatchEdit"]>,
  extras?: EditingOptions<TRow>
) => TableFeature<TRow>;

/** Row reorder with a kit's handle and move menu. @public */
export type RowReorderFactory = <TRow>(
  onRowReorder: RowReorderHandler<TRow>,
  options?: MaybeRefOrGetter<RowReorderOptions<TRow> | undefined>
) => TableFeature<TRow>;

/**
 * A factory of a feature list whose callbacks take their row type from the
 * table the list is written in.
 *
 * @public
 */
export type RowTypedListFactory<TFactory> =
  /** The row is the table's own when the feature is written inside it. */
  (<TRow>(...form: NoCall) => RowTypedFeatureList<TRow>) & TFactory;

/** All of editing, as one entry. @public */
export type EditingFamilyFactory = <TRow>(
  onCellEdit: CellEditHandler<TRow>,
  extras?: EditingOptions<TRow>
) => readonly TableFeature<TRow>[];

/** All of filtering, as one entry. @public */
export type FilteringFamilyFactory = <TRow>(
  defs: readonly FilterDef<TRow>[]
) => readonly TableFeature<TRow>[];

/** Only configured members join the useful zero-argument feature list. @public */
export interface StandardFeatureOptions<TRow> {
  /** Group rows by these column keys. */
  readonly grouping?: string | readonly string[];
  /** Host-owned actions offered for selected rows. */
  readonly bulkActions?: readonly BulkAction[];
  /** Typed declarative filter definitions. */
  readonly filters?: readonly FilterDef<TRow>[];
  /** Saved-view persistence and naming. */
  readonly savedViews?: UseSavedViewsOptions;
  /**
   * The address namespace and adapter of the view. `false` keeps the view in
   * memory.
   */
  readonly urlState?: UrlStateOptions | false;
  /** Show Find in the toolbar; keyboard Find remains available without it. */
  readonly findButton?: boolean;
}

/** A kit's standard table, as one entry. @public */
export interface StandardFeaturesFactory {
  (): StaticTableFeature[];
  /** The row is the table's own when the feature is written inside it. */
  <TRow>(...form: NoCall): RowTypedFeatureList<TRow>;
  <TRow>(options?: StandardFeatureOptions<TRow>): TableFeature<TRow>[];
}

/** The editing family's members, in the order a table takes them. @public */
export const kitEditingFamily: <TRow>(
  factories: CoreEditingFamilyFactories<
    TableFeature<TRow>,
    CellEditHandler<TRow>,
    EditingOptions<TRow> | undefined
  >,
  onCellEdit: CellEditHandler<TRow>,
  extras?: EditingOptions<TRow>
) => readonly TableFeature<TRow>[] = editingFamilyList;

/** The filtering family's members, in the order a table takes them. @public */
export const kitFilteringFamily: <TRow>(
  factories: CoreFilteringFamilyFactories<TableFeature<TRow>, FilterDef<TRow>>,
  defs: readonly FilterDef<TRow>[]
) => readonly TableFeature<TRow>[] = filteringFamilyList;

/** The standard table's members, in the order a table takes them. @public */
export const kitStandardFeatures: <TRow>(
  factories: CoreStandardFeatureFactories<
    TableFeature<TRow>,
    BulkAction,
    FilterDef<TRow>,
    UseSavedViewsOptions
  >,
  options?: StandardFeatureOptions<TRow>
) => TableFeature<TRow>[] = standardFeatureList;

/**
 * Build a kit's `standardFeatures()`.
 *
 * @param factories - Returns the kit's own feature factories.
 * @returns The factory of the feature list.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitStandardFeatures(
  factories: <TRow>() => CoreStandardFeatureFactories<
    TableFeature<TRow>,
    BulkAction,
    FilterDef<TRow>,
    UseSavedViewsOptions
  >
): StandardFeaturesFactory {
  return (<TRow>(options?: StandardFeatureOptions<TRow>) =>
    kitStandardFeatures<TRow>(
      factories<TRow>(),
      options
    )) as StandardFeaturesFactory;
}
