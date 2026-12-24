import type { StaticTableFeature } from "@adapttable/vue";
import {
  batchEditBarSlotKey,
  createKitBatchEditing,
  createKitEditing,
  createKitEditingFamily,
  createKitRowEditing,
  editableCellSlotKey,
  extendFeature,
  rowEditActionsSlotKey,
  slotRender,
  UNDO_REDO_CONTROL,
} from "@adapttable/vue/adapter";
import {
  dirtyIndicators,
  editHistory,
  undoRedoButtons as bindingUndoRedoButtons,
} from "@adapttable/vue/features";
import { h } from "vue";

import NaiveBatchEditBar from "./editing/NaiveBatchEditBar.vue";
import NaiveEditableCell from "./editing/NaiveEditableCell.vue";
import { NaiveHistoryButtons } from "./editing/NaiveHistoryButtons";
import NaiveRowEditActions from "./editing/NaiveRowEditActions.vue";

// Made once: a row is drawn again only when what draws it changes.
const CELL_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ editableCellSlotKey<unknown>(),
  (props) => h(NaiveEditableCell<unknown>, { ...props })
);
const ROW_ACTIONS_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ rowEditActionsSlotKey<unknown>(),
  (props) => h(NaiveRowEditActions<unknown>, { ...props })
);

/** Naive controls keep all validation, save and host-write transitions in the binding. @public */
export const editing = /* @__PURE__ */ createKitEditing(CELL_DRAW);

/** Edit a row as one gesture with explicit Naive UI Save and Cancel controls. @public */
export const rowEditing = /* @__PURE__ */ createKitRowEditing(
  CELL_DRAW,
  ROW_ACTIONS_DRAW
);

/** Stage edits across rows; host writes happen only on the batch Save action. @public */
export const batchEditing = /* @__PURE__ */ createKitBatchEditing(
  CELL_DRAW,
  /* @__PURE__ */ slotRender(
    /* @__PURE__ */ batchEditBarSlotKey<unknown>(),
    (props) => h(NaiveBatchEditBar<unknown>, { ...props })
  )
);

export { default as NaiveBatchEditBar } from "./editing/NaiveBatchEditBar.vue";
export { default as NaiveEditableCell } from "./editing/NaiveEditableCell.vue";
export { default as NaiveRowEditActions } from "./editing/NaiveRowEditActions.vue";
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

/** Opt-in Naive UI Undo and Redo buttons use the shell's history projection. */
export function undoRedoButtons(): StaticTableFeature {
  return extendFeature(bindingUndoRedoButtons(), [
    slotRender(UNDO_REDO_CONTROL, (props) =>
      h(NaiveHistoryButtons, { ...props })
    ),
  ]);
}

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
