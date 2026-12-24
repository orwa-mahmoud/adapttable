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

import { ElementEditableCell } from "./editing/ElementEditableCell";
import {
  ElementBatchEditBar,
  ElementRowEditActions,
} from "./editing/ElementEditingActions";
import { ElementHistoryButtons } from "./editing/ElementHistoryButtons";

// Made once: a row is drawn again only when what draws it changes.
const CELL_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ editableCellSlotKey<unknown>(),
  (props) => h(ElementEditableCell<unknown>, { ...props })
);
const ROW_ACTIONS_DRAW = /* @__PURE__ */ slotRender(
  /* @__PURE__ */ rowEditActionsSlotKey<unknown>(),
  (props) => h(ElementRowEditActions<unknown>, { ...props })
);

/** Element controls keep all validation, save and host-write transitions in the binding. @public */
export const editing = ((onCellEdit, extras) =>
  extendFeature(bindingEditing(onCellEdit, extras), [
    CELL_DRAW,
  ])) satisfies EditingFactory as RowTypedFactory<EditingFactory>;

/** Edit a row as one gesture with explicit Element Plus Save and Cancel controls. @public */
export const rowEditing = ((onRowEdit, extras) =>
  extendFeature(bindingRowEditing(onRowEdit, extras), [
    CELL_DRAW,
    ROW_ACTIONS_DRAW,
  ])) satisfies RowEditingFactory as RowTypedFactory<RowEditingFactory>;

/** Stage edits across rows; host writes happen only on the batch Save action. @public */
export const batchEditing = ((onBatchEdit, extras) =>
  extendFeature(bindingBatchEditing(onBatchEdit, extras), [
    CELL_DRAW,
    slotRender(batchEditBarSlotKey<unknown>(), (props) =>
      h(ElementBatchEditBar<unknown>, { ...props })
    ),
  ])) satisfies BatchEditingFactory as RowTypedFactory<BatchEditingFactory>;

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
