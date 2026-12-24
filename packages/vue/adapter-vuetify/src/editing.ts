import { type CellEditHandler, type StaticTableFeature } from "@adapttable/vue";
import {
  batchEditBarSlotKey,
  type BatchEditingFactory,
  editableCellSlotKey,
  type EditingFactory,
  type EditingFamilyFactory,
  extendFeature,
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
  undoRedoButtons as bindingUndoRedoButtons,
} from "@adapttable/vue/features";
import { h } from "vue";

import { VuetifyHistoryButtons } from "./editing/HistoryButtons";
import VuetifyBatchEditBar from "./editing/VuetifyBatchEditBar.vue";
import VuetifyEditableCell from "./editing/VuetifyEditableCell.vue";
import VuetifyRowEditActions from "./editing/VuetifyRowEditActions.vue";

// Made once: a row is drawn again only when what draws it changes.
const CELL_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ editableCellSlotKey<unknown>(),
  (props) => h(VuetifyEditableCell<unknown>, { ...props })
);
const ROW_ACTIONS_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ rowEditActionsSlotKey<unknown>(),
  (props) => h(VuetifyRowEditActions<unknown>, { ...props })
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
      h(VuetifyBatchEditBar<unknown>, { ...props })
    ),
  ])) satisfies BatchEditingFactory as RowTypedFactory<BatchEditingFactory>;

export function undoRedoButtons(): StaticTableFeature {
  return extendFeature(bindingUndoRedoButtons(), [
    slotRender(UNDO_REDO_CONTROL, (props) =>
      h(VuetifyHistoryButtons, { ...props })
    ),
  ]);
}

export { VuetifyBatchEditBar, VuetifyEditableCell, VuetifyRowEditActions };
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
