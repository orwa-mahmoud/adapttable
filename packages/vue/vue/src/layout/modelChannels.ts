import type {
  ConfirmHandler,
  Direction,
  EditHistoryState,
  EditingBundle,
  RowAction,
} from "@adapttable/core";
/** Typed channels owned by the binding; optional factories publish their models. */
import {
  BATCH_EDIT_BAR,
  type BatchEditBarProps,
  EDITABLE_CELL,
  type EditableCellSlotProps,
  type FeatureSlotKey,
  featureSlotKey,
  type FeatureStateKey,
  featureStateKey,
  FILTER_HEADER,
  type FilterHeaderControlProps,
  ROW_EDIT_ACTIONS,
  type RowEditActionsProps,
  type RowPinningState,
  type SlotFill,
} from "@adapttable/core/binding";
import type { ComputedRef, VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type { ColumnDef } from "../columnDef";
import type { ColumnLayout } from "../columns/columnLayout";
import type { FeatureState } from "../featureState";
import type { FilterPanelModel } from "../filters/filterPanelChrome";
import type {
  TableGrouping,
  TableRowDetail,
  TableTree,
} from "../hierarchy/models";
import type { TableRowInventory } from "../hierarchy/rowInventory";
import type { RowSelection } from "../selection/selection";
import type { UseDataTableResult } from "../useDataTable";
import type { ResolvedTableOptions } from "../useDataTableShell";
import type {
  DesktopTableModel,
  MobileCardsModel,
  TableHeaderModel,
  TableRowModel,
} from "./tableModels";
export const ROW_PINNING_MODEL = featureStateKey<RowPinningState<unknown>>(
  "vue-row-pinning-model"
);
/** The same stable channel, specialized to the current table's row type. */
export function rowPinningModelKey<TRow>(): FeatureStateKey<
  RowPinningState<TRow>
> {
  return ROW_PINNING_MODEL;
}
export interface TableBodyProjectionInput<TRow> {
  readonly table: UseDataTableResult<TRow>;
  readonly rowInventory?: TableRowInventory<TRow>;
  readonly options: ResolvedTableOptions<TRow>;
  readonly desktop: DesktopTableModel<TRow>;
  readonly mobile: MobileCardsModel<TRow>;
  readonly pinning?: RowPinningState<TRow>;
  readonly grouping?: TableGrouping<TRow>;
  readonly tree?: TableTree<TRow>;
  readonly detail?: TableRowDetail<TRow>;
  readonly selection?: RowSelection;
}
export interface TableBodyProjection<TRow> {
  readonly desktop: DesktopTableModel<TRow>;
  readonly mobile: MobileCardsModel<TRow>;
}
export type TableBodyProjector<TRow> = (
  input: TableBodyProjectionInput<TRow>
) => TableBodyProjection<TRow>;

/**
 * What a part that comes with a feature reads of the table to draw its rows.
 * A feature publishes the function that makes the part; the table makes it
 * once, in its own scope, and keeps it.
 */
export interface RowPartInput<TRow> {
  readonly state: FeatureState;
  readonly table: UseDataTableResult<TRow>;
  /** The data rows drawn, in order. */
  readonly visibleRows: () => readonly TRow[];
  /** The models of the body's data rows, in order. */
  readonly bodyRows: () => readonly TableRowModel<TRow>[];
  /** What the table's features draw, by slot. */
  readonly fills: () => ReadonlyMap<string, readonly SlotFill<VNodeChild>[]>;
  /** The kit's controls a row draws. */
  readonly rowFills: () => ReadonlyMap<string, readonly SlotFill<VNodeChild>[]>;
}

/**
 * Where the editing bundle is read. A feature publishes it through
 * `editingModelKey`, which brings the row editor with it.
 */
export function editingStateKey<TRow>(): FeatureStateKey<EditingBundle<TRow>> {
  return featureStateKey<EditingBundle<TRow>>("vue-editing-model");
}
/** How rows draw while they can be edited. */
export interface RowEditor<TRow> {
  /** The editing view a row's edit controls draw with. */
  readonly view: (row: TableRowModel<TRow>) => EditingBundle<TRow> | undefined;
  /** The row with its editable cells and its unsaved mark. */
  readonly decorate: (row: TableRowModel<TRow>) => TableRowModel<TRow>;
}
/** How rows and headers draw with cell navigation or find on. */
export interface RowNavigation<TRow> {
  readonly decorate: (row: TableRowModel<TRow>) => TableRowModel<TRow>;
  readonly header: (header: TableHeaderModel<TRow>) => TableHeaderModel<TRow>;
}
export function rowEditorKey<TRow>(): FeatureStateKey<
  (input: RowPartInput<TRow>) => RowEditor<TRow>
> {
  return featureStateKey("vue-row-editor");
}
export function editableCellSlotKey<TRow>(): FeatureSlotKey<
  EditableCellSlotProps<TRow, EditingBundle<TRow>, ColumnDef<TRow>, VNodeChild>
> {
  return featureSlotKey<
    EditableCellSlotProps<
      TRow,
      EditingBundle<TRow>,
      ColumnDef<TRow>,
      VNodeChild
    >
  >(EDITABLE_CELL.id, { single: EDITABLE_CELL.single });
}
export interface RowActionsModel<TRow> {
  readonly canAdd: boolean;
  readonly addRow: () => unknown;
  readonly actions: readonly RowAction<TRow>[];
  readonly rowActions: RowAction<TRow>[] | undefined;
  readonly hasRowActions: boolean;
  readonly hostActions?: readonly RowAction<TRow>[];
}
export const ROW_ACTIONS_MODEL = featureStateKey<RowActionsModel<unknown>>(
  "vue-row-actions-model"
);
export function rowActionsModelKey<TRow>(): FeatureStateKey<
  RowActionsModel<TRow>
> {
  return ROW_ACTIONS_MODEL;
}
/**
 * The live column layout, published while a layout feature is composed. The
 * table reads it from this channel, so a table without a layout feature never
 * loads the layout controller.
 */
export const COLUMN_LAYOUT_MODEL = featureStateKey<
  ComputedRef<ColumnLayout<unknown>>
>("vue-column-layout-model");
export function columnLayoutModelKey<TRow>(): FeatureStateKey<
  ComputedRef<ColumnLayout<TRow>>
> {
  return featureStateKey<ComputedRef<ColumnLayout<TRow>>>(
    COLUMN_LAYOUT_MODEL.id
  );
}
export interface ColumnResizeModel {
  readonly attrs: (key: string, label: string) => Attrs | undefined;
}
export const COLUMN_RESIZE_MODEL = featureStateKey<ColumnResizeModel>(
  "vue-column-resize-model"
);

export interface RowActionControl<TRow> {
  readonly key: string;
  readonly label: string;
  readonly action: RowAction<TRow>;
  readonly attrs: Attrs;
}
export interface RowActionControlsInput<TRow> {
  readonly row: TRow;
  readonly actions: readonly RowAction<TRow>[];
  readonly confirm: ConfirmHandler;
  readonly cancelLabel: string;
  readonly enabled: () => boolean;
}
export type RowActionControlsProjector<TRow> = (
  input: RowActionControlsInput<TRow>
) => readonly RowActionControl<TRow>[];

export interface VueHeaderFilterControlProps<
  TRow,
> extends FilterHeaderControlProps<TRow> {
  readonly dir?: Direction;
}
export interface HeaderFilterModel<TRow> {
  readonly controls: ReadonlyMap<string, VueHeaderFilterControlProps<TRow>>;
  /** Whether the header stands without rows. Absent, it goes with them. */
  readonly headerAlone?: () => boolean;
}
export const HEADER_FILTER_MODEL = featureStateKey<HeaderFilterModel<unknown>>(
  "vue-header-filter-model"
);
export function headerFilterModelKey<TRow>(): FeatureStateKey<
  HeaderFilterModel<TRow>
> {
  return featureStateKey<HeaderFilterModel<TRow>>(HEADER_FILTER_MODEL.id);
}
export function headerFilterSlotKey<TRow>(): FeatureSlotKey<
  VueHeaderFilterControlProps<TRow>
> {
  return featureSlotKey<VueHeaderFilterControlProps<TRow>>(FILTER_HEADER.id, {
    single: FILTER_HEADER.single,
  });
}

export const EDIT_HISTORY_MODEL = featureStateKey<EditHistoryState<unknown>>(
  "vue-edit-history-model"
);
export function editHistoryModelKey<TRow>(): FeatureStateKey<
  EditHistoryState<TRow>
> {
  return EDIT_HISTORY_MODEL;
}

/** Optional editing structure; the model supplies only props and host actions. */
export interface EditingChromeModel<TRow> {
  readonly row?: (
    row: TRow,
    rowId: string,
    actions: readonly RowAction<TRow>[] | undefined,
    editing?: EditingBundle<TRow>
  ) => {
    readonly props: RowEditActionsProps<TRow>;
    readonly actions: readonly RowAction<TRow>[];
  };
  readonly batch?: BatchEditBarProps<TRow>;
}
export const EDITING_CHROME_MODEL = featureStateKey<
  EditingChromeModel<unknown>
>("vue-editing-chrome-model");
export function editingChromeModelKey<TRow>(): FeatureStateKey<
  EditingChromeModel<TRow>
> {
  return featureStateKey<EditingChromeModel<TRow>>(EDITING_CHROME_MODEL.id);
}
export function rowEditActionsSlotKey<TRow>(): FeatureSlotKey<
  RowEditActionsProps<TRow>
> {
  return featureSlotKey<RowEditActionsProps<TRow>>(ROW_EDIT_ACTIONS.id, {
    single: ROW_EDIT_ACTIONS.single,
  });
}
export function batchEditBarSlotKey<TRow>(): FeatureSlotKey<
  BatchEditBarProps<TRow>
> {
  return BATCH_EDIT_BAR;
}

export function filterViewKey<TRow>(): FeatureStateKey<FilterPanelModel<TRow>> {
  return featureStateKey("vue-filter-view");
}
