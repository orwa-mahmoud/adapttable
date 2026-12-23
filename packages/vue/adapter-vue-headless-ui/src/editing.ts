import {
  type CellEditHandler,
  type NoCall,
  type RowTypedFeature,
  type RowTypedFeatureList,
  type StaticTableFeature,
  type TableEditingOptions,
  type TableFeature,
} from "@adapttable/vue";
import {
  batchEditBarSlotKey,
  editableCellSlotKey,
  editingFamilyList,
  extendFeature,
  HistoryButtonsChrome,
  rowEditActionsSlotKey,
  slotRender,
  UNDO_REDO_CONTROL,
} from "@adapttable/vue/adapter";
import {
  batchEditing as bindingBatchEditing,
  dirtyIndicators,
  editHistory,
  editing as bindingEditing,
  type EditingOptions,
  rowEditing as bindingRowEditing,
  undoRedoButtons as bindingUndoRedo,
} from "@adapttable/vue/features";
import { h } from "vue";

import { headlessButton } from "./controls/basic";
import BatchEditBar from "./editing/BatchEditBar.vue";
import EditableCell from "./editing/EditableCell.vue";
import RowEditActions from "./editing/RowEditActions.vue";

// Made once: a row is drawn again only when what draws it changes.
const CELL_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ editableCellSlotKey<unknown>(),
  (props) => h(EditableCell<unknown>, { ...props })
);
const ROW_ACTIONS_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ rowEditActionsSlotKey<unknown>(),
  (props) => h(RowEditActions<unknown>, { ...props })
);

/** The row is the table's own when the feature is written inside it. @public */
export function editing<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function editing<TRow>(
  onCellEdit: CellEditHandler<TRow>,
  extras?: EditingOptions<TRow>
): TableFeature<TRow>;
export function editing<TRow>(
  onCellEdit: CellEditHandler<TRow>,
  extras: EditingOptions<TRow> = {}
): TableFeature<TRow> {
  return extendFeature(bindingEditing(onCellEdit, extras), [CELL_DRAW]);
}
/** The row is the table's own when the feature is written inside it. @public */
export function rowEditing<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function rowEditing<TRow>(
  onRowEdit: NonNullable<TableEditingOptions<TRow>["onRowEdit"]>,
  extras?: EditingOptions<TRow>
): TableFeature<TRow>;
export function rowEditing<TRow>(
  onRowEdit: NonNullable<TableEditingOptions<TRow>["onRowEdit"]>,
  extras: EditingOptions<TRow> = {}
): TableFeature<TRow> {
  return extendFeature(bindingRowEditing(onRowEdit, extras), [
    CELL_DRAW,
    ROW_ACTIONS_DRAW,
  ]);
}
/** The row is the table's own when the feature is written inside it. @public */
export function batchEditing<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function batchEditing<TRow>(
  onBatchEdit: NonNullable<TableEditingOptions<TRow>["onBatchEdit"]>,
  extras?: EditingOptions<TRow>
): TableFeature<TRow>;
export function batchEditing<TRow>(
  onBatchEdit: NonNullable<TableEditingOptions<TRow>["onBatchEdit"]>,
  extras: EditingOptions<TRow> = {}
): TableFeature<TRow> {
  return extendFeature(bindingBatchEditing(onBatchEdit, extras), [
    CELL_DRAW,
    slotRender(batchEditBarSlotKey<TRow>(), (props) =>
      h(BatchEditBar<TRow>, { ...props })
    ),
  ]);
}
export function undoRedoButtons(): StaticTableFeature {
  return extendFeature(bindingUndoRedo(), [
    slotRender(UNDO_REDO_CONTROL, (props) =>
      HistoryButtonsChrome({
        ...props,
        slots: { Button: ({ attrs, label }) => headlessButton(attrs, label) },
      })
    ),
  ]);
}
export { default as BatchEditBar } from "./editing/BatchEditBar.vue";
export { default as EditableCell } from "./editing/EditableCell.vue";
export { default as RowEditActions } from "./editing/RowEditActions.vue";
export type {
  BatchEditingState,
  BatchRowEdit,
  CellEditHandler,
  RowEditingState,
  TableEditingOptions,
} from "@adapttable/vue";
export type { RowEditIcons } from "@adapttable/vue/adapter";
export type { EditingOptions } from "@adapttable/vue/features";
export { dirtyIndicators, editHistory };

/** The row is the table's own when the feature is written inside it. @public */
export function editingFamily<TRow>(...form: NoCall): RowTypedFeatureList<TRow>;
/**
 * All of editing — cell editing, dirty marks, edit history and undo
 * controls — with this kit's controls, passed to `features` as one entry.
 * Row and batch editing join beside it.
 *
 * @public
 */
export function editingFamily<TRow>(
  onCellEdit: CellEditHandler<TRow>,
  extras?: EditingOptions<TRow>
): readonly TableFeature<TRow>[];
export function editingFamily<TRow>(
  onCellEdit: CellEditHandler<TRow>,
  extras?: EditingOptions<TRow>
): readonly TableFeature<TRow>[] {
  return editingFamilyList<
    TableFeature<TRow>,
    CellEditHandler<TRow>,
    EditingOptions<TRow> | undefined
  >(
    {
      editing: (save, more) => editing(save, more),
      dirtyIndicators,
      editHistory: () => editHistory(),
      undoRedoButtons,
    },
    onCellEdit,
    extras
  );
}
