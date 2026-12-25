import type { StaticTableFeature } from "@adapttable/vue";
import {
  batchEditBarSlotKey,
  createKitBatchEditing,
  createKitEditing,
  createKitEditingFamily,
  createKitRowEditing,
  editableCellSlotKey,
  extendFeature,
  HistoryButtonsChrome,
  rowEditActionsSlotKey,
  slotRender,
  UNDO_REDO_CONTROL,
} from "@adapttable/vue/adapter";
import {
  dirtyIndicators,
  editHistory,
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
export const editing = /* @__PURE__ */ createKitEditing(CELL_DRAW);
/** Row editing with this kit's editors, Save and Cancel. @public */
export const rowEditing = /* @__PURE__ */ createKitRowEditing(
  CELL_DRAW,
  ROW_ACTIONS_DRAW
);
/** Batch editing with this kit's editors and its bar. @public */
export const batchEditing = /* @__PURE__ */ createKitBatchEditing(
  CELL_DRAW,
  /* @__PURE__ */ slotRender(
    /* @__PURE__ */ batchEditBarSlotKey<unknown>(),
    (props) => h(BatchEditBar<unknown>, { ...props })
  )
);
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
export const editingFamily = /* @__PURE__ */ createKitEditingFamily(
  editing,
  undoRedoButtons
);
