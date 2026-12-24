import { type CellEditHandler, type StaticTableFeature } from "@adapttable/vue";
import {
  batchEditBarSlotKey,
  type BatchEditingFactory,
  editableCellSlotKey,
  type EditingFactory,
  type EditingFamilyFactory,
  extendFeature,
  HistoryButtonsChrome,
  kitEditingFamily,
  rowEditActionsSlotKey,
  type RowEditingFactory,
  type RowTypedFactory,
  type RowTypedListFactory,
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

/** Cell editing with this kit's editors. @public */
export const editing = ((onCellEdit, extras) =>
  extendFeature(bindingEditing(onCellEdit, extras), [
    CELL_DRAW,
  ])) satisfies EditingFactory as RowTypedFactory<EditingFactory>;
/** Row editing with this kit's editors, Save and Cancel. @public */
export const rowEditing = ((onRowEdit, extras) =>
  extendFeature(bindingRowEditing(onRowEdit, extras), [
    CELL_DRAW,
    ROW_ACTIONS_DRAW,
  ])) satisfies RowEditingFactory as RowTypedFactory<RowEditingFactory>;
/** Batch editing with this kit's editors and its bar. @public */
export const batchEditing = ((onBatchEdit, extras) =>
  extendFeature(bindingBatchEditing(onBatchEdit, extras), [
    CELL_DRAW,
    slotRender(batchEditBarSlotKey<unknown>(), (props) =>
      h(BatchEditBar<unknown>, { ...props })
    ),
  ])) satisfies BatchEditingFactory as RowTypedFactory<BatchEditingFactory>;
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

/**
 * All of editing — cell editing, dirty marks, edit history and undo
 * controls — with this kit's controls, passed to `features` as one entry.
 * Row and batch editing join beside it.
 *
 * @public
 */
export const editingFamily = (<TRow>(
  onCellEdit: CellEditHandler<TRow>,
  extras?: EditingOptions<TRow>
) =>
  kitEditingFamily<TRow>(
    {
      editing: (save, more) => editing(save, more),
      dirtyIndicators,
      editHistory: () => editHistory(),
      undoRedoButtons,
    },
    onCellEdit,
    extras
  )) satisfies EditingFamilyFactory as RowTypedListFactory<EditingFamilyFactory>;
