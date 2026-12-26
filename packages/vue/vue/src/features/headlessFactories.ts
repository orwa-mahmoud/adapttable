/** Optional, UI-free feature declarations over the shared neutral patches. */
import type {
  CellSpanOptions,
  GetCellSpan,
  PinnedRows,
  RowHeight,
  RowStyle,
} from "@adapttable/core";
import {
  coreCellSpan,
  coreCollapsibleColumnGroups,
  coreColumnGroups,
  coreExtraRows,
  type CoreFeature,
  coreFeature,
  coreFitColumns,
  coreMultiSort,
  corePinnedSummaryRows,
  coreResizableColumns,
  coreRowAppearance,
  coreSelection,
  type SelectionFeatureOptions as CoreSelectionFeatureOptions,
} from "@adapttable/core/binding";

import {
  columnGroupHeaders,
  plainColumnGroupToggle,
} from "../columns/columnGroupHeaders";
import { layoutFeature } from "../columns/columnLayoutModel";
import { mountColumnResize } from "../columns/columnResize";
import type { ColumnGroupToggleDraw } from "../layout/headerRows";
import type { ExtraRow } from "../rows/extraRows";
import { projectHeadlessRows } from "../rows/headlessRowsModel";
import { selectionByRowKey } from "../selection/selectionByRowKey";
import {
  ROW_SELECTION_OPTION,
  selectingFeature,
} from "../selection/selectionFeature";
import type { TableParts } from "../shell/tableParts";
import type { MaybeRefOrGetterOptional } from "../store";
import type {
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "./tableFeature";

export type { ExtraEntry, ExtraRow, ExtraRowKind } from "../rows/extraRows";
export type {
  CellSpanAppearance,
  CellSpanRequest,
  GetCellSpan,
  GetCellSpanArgs,
  PinnedRows,
  PinnedSummaryEntry,
  RowHeight,
  RowPinSide,
  RowStyle,
} from "@adapttable/core";

/** Per-row presentation callbacks receive dataset-relative row indexes. @public */
export interface RowAppearanceOptions<TRow> {
  readonly rowClassName?: (row: TRow, index: number) => string | undefined;
  readonly rowStyle?: RowStyle<TRow>;
  readonly rowHeight?: RowHeight<TRow>;
}

function rowAware<TRow>(feature: CoreFeature<TRow>): TableFeature<TRow> {
  return {
    id: feature.id,
    labels: feature.labels,
    contrast: feature.contrast,
    apply: (input) => feature.apply?.(input) ?? {},
    setup: feature.setup ? (host) => feature.setup?.(host) : undefined,
    mount: feature.mount?.bind(feature),
  };
}

/** Add Shift-click multi-column sorting. @public */
export function multiSort(): StaticTableFeature {
  return coreMultiSort();
}
/**
 * What Vue's `selection()` takes; the host's ids may be a ref or a getter.
 *
 * @typeParam TRow - The row type.
 *
 * @public
 */
export type SelectionFeatureOptions<TRow = unknown> =
  CoreSelectionFeatureOptions<
    TRow,
    MaybeRefOrGetterOptional<readonly string[]>
  >;
/**
 * Let rows be selected. `bulkActions()` selects rows too; this carries the
 * selection's options to both.
 *
 * @public
 */
export function selection(
  options?: Omit<SelectionFeatureOptions, "getId">
): StaticTableFeature;
/** The row is the table's own when the feature is written inside it. @public */
export function selection<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Let rows be selected by an id other than the row key.
 *
 * @public
 */
export function selection<TRow>(
  options: SelectionFeatureOptions<TRow> & {
    readonly getId: (row: TRow) => string;
  }
): TableFeature<TRow>;
export function selection<TRow>(
  options: SelectionFeatureOptions<TRow> = {}
): TableFeature<TRow> | StaticTableFeature {
  if (options.getId) {
    const base = rowAware(coreSelection(options));
    const byOwnId: TableFeature<TRow> = {
      ...base,
      apply: (input) => ({
        ...base.apply?.(input),
        ...ROW_SELECTION_OPTION,
        selectionByRowKey,
      }),
    };
    return byOwnId;
  }
  const { selectedIds, defaultSelectedIds, onSelectionChange } = options;
  return selectingFeature(
    coreSelection<unknown, MaybeRefOrGetterOptional<readonly string[]>>({
      selectedIds,
      defaultSelectedIds,
      onSelectionChange,
    })
  );
}
/**
 * Apply the column layout a table is given: the hidden columns, order, pins
 * and widths of `columnLayout` or `defaultColumnLayout`. It draws no control.
 *
 * ```vue
 * <script setup lang="ts">
 * import { columnLayout } from "@adapttable/vuetify/column-layout";
 *
 * const features = [columnLayout()];
 * </script>
 *
 * <template>
 *   <DataTable
 *     :features="features"
 *     :default-column-layout="{ hidden: ['notes'], pinned: { name: 'start' } }"
 *   />
 * </template>
 * ```
 *
 * @public
 */
export function columnLayout(): StaticTableFeature {
  return layoutFeature(coreFeature("column-layout"));
}
/** Let columns share the table width. @public */
export function fitColumns(): StaticTableFeature {
  return layoutFeature(coreFitColumns());
}
/** Enable adapter-owned resize handles. @public */
export function resizableColumns(): StaticTableFeature {
  return {
    ...layoutFeature(coreResizableColumns()),
    mount: mountColumnResize,
  };
}
/** Draw spanning headers over grouped columns; without it the leaves share one flat header row. @public */
export function columnGroups(): StaticTableFeature {
  const base = coreColumnGroups();
  return {
    ...base,
    apply: (input) => ({
      ...base.apply?.(input),
      ...({ headerGroups: columnGroupHeaders } satisfies TableParts),
    }),
  };
}
/**
 * Column groups that open and close, with a kit's own toggle.
 *
 * @param toggle - Draws the toggle of one group. Without it the toggle is a
 *   plain button.
 * @returns The kit's `collapsibleColumnGroups`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterCollapsibleColumnGroupsFeature(
  toggle: ColumnGroupToggleDraw = plainColumnGroupToggle
): () => StaticTableFeature {
  return () => {
    const base = layoutFeature(coreCollapsibleColumnGroups());
    return {
      ...base,
      apply: (input) => ({
        ...base.apply?.(input),
        ...({
          headerGroups: columnGroupHeaders,
          columnGroupToggle: toggle,
        } satisfies TableParts),
      }),
    };
  };
}
/** Enable collapsible grouped headers; draws the spanning headers too. @public */
export const collapsibleColumnGroups: () => StaticTableFeature =
  /* @__PURE__ */ createAdapterCollapsibleColumnGroupsFeature();
/** The row is the table's own when the feature is written inside it. @public */
export function cellSpan<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** Merge the cells selected by the host's span callback. @public */
export function cellSpan<TRow>(
  getCellSpan: GetCellSpan<TRow>,
  options?: CellSpanOptions
): TableFeature<TRow>;
export function cellSpan<TRow>(
  getCellSpan: GetCellSpan<TRow>,
  options?: CellSpanOptions
): TableFeature<TRow> {
  const base = rowAware(coreCellSpan<TRow>(getCellSpan, options));
  return {
    ...base,
    apply: (input) => ({
      ...base.apply?.(input),
      bodyModel: projectHeadlessRows,
    }),
  };
}
/** Insert native-to-Vue content between data rows. @public */
export function extraRows(rows: readonly ExtraRow[]): StaticTableFeature {
  const base = coreExtraRows(rows);
  return {
    ...base,
    apply: (input) => ({
      ...base.apply?.(input),
      bodyModel: projectHeadlessRows,
    }),
  };
}
/** The row is the table's own when the feature is written inside it. @public */
export function pinnedSummaryRows<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** Pin independent summary objects outside sorting, filtering and selection. @public */
export function pinnedSummaryRows<TRow>(
  pinnedRows: PinnedRows<TRow>
): TableFeature<TRow>;
export function pinnedSummaryRows<TRow>(
  pinnedRows: PinnedRows<TRow>
): TableFeature<TRow> {
  const base = rowAware(corePinnedSummaryRows<TRow>(pinnedRows));
  return {
    ...base,
    apply: (input) => ({
      ...base.apply?.(input),
      bodyModel: projectHeadlessRows,
    }),
  };
}
/** The row is the table's own when the feature is written inside it. @public */
export function rowAppearance<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** Apply host-owned row class, style and height. @public */
export function rowAppearance<TRow>(
  options: RowAppearanceOptions<TRow>
): TableFeature<TRow>;
export function rowAppearance<TRow>(
  options: RowAppearanceOptions<TRow>
): TableFeature<TRow> {
  const base = rowAware(coreRowAppearance<TRow>({ ...options }));
  return {
    ...base,
    apply: (input) => ({
      ...base.apply?.(input),
      bodyModel: projectHeadlessRows,
    }),
  };
}
export type { ColumnMetadata, CssProperties } from "@adapttable/core";
export type { BodyCell } from "@adapttable/core/binding";
