import type { StaticTableFeature } from "@adapttable/react";
import {
  createAdapterBatchEditing,
  createAdapterEditHistory,
  createAdapterEditing,
  createAdapterEditingFamily,
  createAdapterRowEditing,
  createAdapterUndoRedoButtons,
} from "@adapttable/react/adapter";
import { dirtyIndicators as bindingDirtyIndicators } from "@adapttable/react/features";

import { EditableDataCell } from "./components/EditableCell";
import { BatchEditBar, RowEditActions } from "./components/kitControls";
import { UndoRedoButtons } from "./components/toolbarExtras";

// Each feature is built on its own, so a table keeps only the ones it names.

/** Edit a single cell in place with this kit's controls. @public */
export const editing = /* @__PURE__ */ createAdapterEditing(EditableDataCell);
/** Edit a whole row with this kit's controls. @public */
export const rowEditing = /* @__PURE__ */ createAdapterRowEditing(
  EditableDataCell,
  RowEditActions
);
/** Mark unsaved rows and cells. @public */
export const dirtyIndicators: () => StaticTableFeature = bindingDirtyIndicators;
/** Track edit history. @public */
export const editHistory = /* @__PURE__ */ createAdapterEditHistory();
/** Add undo and redo controls. @public */
export const undoRedoButtons =
  /* @__PURE__ */ createAdapterUndoRedoButtons(UndoRedoButtons);
/** Hold edits until the batch is saved or discarded. @public */
export const batchEditing = /* @__PURE__ */ createAdapterBatchEditing(
  EditableDataCell,
  BatchEditBar
);

/**
 * All of editing — cell editing, dirty marks, edit history and undo
 * controls — with this kit's controls, passed to `features` as one entry.
 * Row and batch editing join beside it.
 *
 * @public
 */
export const editingFamily = /* @__PURE__ */ createAdapterEditingFamily({
  editing,
  dirtyIndicators,
  editHistory,
  undoRedoButtons,
});
