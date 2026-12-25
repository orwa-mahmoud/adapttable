import type { StaticTableFeature } from "@adapttable/vue";
import {
  batchEditBarDraw,
  createKitBatchEditing,
  createKitEditing,
  createKitEditingFamily,
  createKitRowEditing,
  editableCellDraw,
  extendFeature,
  rowEditActionsDraw,
  slotRender,
  UNDO_REDO_CONTROL,
} from "@adapttable/vue/adapter";
import {
  dirtyIndicators,
  editHistory,
  undoRedoButtons as bindingUndoRedoButtons,
} from "@adapttable/vue/features";
import { h } from "vue";

import { ElementEditableCell } from "./editing/ElementEditableCell";
import {
  ElementBatchEditBar,
  ElementRowEditActions,
} from "./editing/ElementEditingActions";
import { ElementHistoryButtons } from "./editing/ElementHistoryButtons";

// Made once: a row is drawn again only when what draws it changes.
const CELL_DRAW = /* @__PURE__ */ editableCellDraw(ElementEditableCell);
const ROW_ACTIONS_DRAW = /* @__PURE__ */ rowEditActionsDraw(
  ElementRowEditActions
);

/** Element controls keep all validation, save and host-write transitions in the binding. @public */
export const editing = /* @__PURE__ */ createKitEditing(CELL_DRAW);

/** Edit a row as one gesture with explicit Element Plus Save and Cancel controls. @public */
export const rowEditing = /* @__PURE__ */ createKitRowEditing(
  CELL_DRAW,
  ROW_ACTIONS_DRAW
);

/** Stage edits across rows; host writes happen only on the batch Save action. @public */
export const batchEditing = /* @__PURE__ */ createKitBatchEditing(
  CELL_DRAW,
  /* @__PURE__ */ batchEditBarDraw(ElementBatchEditBar)
);

export { ElementEditableCell } from "./editing/ElementEditableCell";
export {
  ElementBatchEditBar,
  ElementRowEditActions,
} from "./editing/ElementEditingActions";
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

/** Opt-in Element Plus Undo and Redo buttons use the shell's history projection. */
export function undoRedoButtons(): StaticTableFeature {
  return extendFeature(bindingUndoRedoButtons(), [
    slotRender(UNDO_REDO_CONTROL, (props) =>
      h(ElementHistoryButtons, { ...props })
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
