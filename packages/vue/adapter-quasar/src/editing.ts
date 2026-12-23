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
  undoRedoButtons as bindingUndoRedoButtons,
} from "@adapttable/vue/features";
import { h } from "vue";

import QuasarBatchEditBar from "./editing/QuasarBatchEditBar.vue";
import QuasarEditableCell from "./editing/QuasarEditableCell.vue";
import { QuasarHistoryButtons } from "./editing/QuasarHistoryButtons";
import QuasarRowEditActions from "./editing/QuasarRowEditActions.vue";

// Made once: a row is drawn again only when what draws it changes.
const CELL_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ editableCellSlotKey<unknown>(),
  (props) => h(QuasarEditableCell<unknown>, { ...props })
);
const ROW_ACTIONS_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ rowEditActionsSlotKey<unknown>(),
  (props) => h(QuasarRowEditActions<unknown>, { ...props })
);
/** The row is the table's own when the feature is written inside it. @public */
export function editing<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** Binding-owned validation and host writes, presented through Quasar editors. */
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
      h(QuasarBatchEditBar<TRow>, { ...props })
    ),
  ]);
}
export function undoRedoButtons(): StaticTableFeature {
  return extendFeature(bindingUndoRedoButtons(), [
    slotRender(UNDO_REDO_CONTROL, (props) =>
      h(QuasarHistoryButtons, { ...props })
    ),
  ]);
}
export { default as QuasarBatchEditBar } from "./editing/QuasarBatchEditBar.vue";
export { default as QuasarEditableCell } from "./editing/QuasarEditableCell.vue";
export { default as QuasarRowEditActions } from "./editing/QuasarRowEditActions.vue";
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
