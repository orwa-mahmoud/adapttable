import {
  BATCH_EDIT_BAR,
  coreBatchEditing,
  coreDirtyIndicators,
  coreEditHistory,
  coreEditing,
  coreRowEditing,
  coreUndoRedoButtons,
  EDITABLE_CELL,
  openEditorFromCell,
  ROW_EDIT_ACTIONS,
  type RowEditIcons,
  undoRedoToolbarProps,
} from "@adapttable/core/binding";
import {
  resolveRowEditTrigger,
  rowEditConflict,
} from "@adapttable/core/editing";
import type {
  FeatureMountContext,
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "@adapttable/vue";
import { computed, watch } from "vue";

import { UNDO_REDO_CONTROL } from "./actions/contracts";
import {
  type EditHistoryOptions,
  type TableEditingOptions,
  useTableEditing,
} from "./editing/editingModels";
import { editingModelKey } from "./editing/rowEditor";
import { toolbarEntry } from "./features/toolbarEntries";
import {
  editHistoryModelKey,
  type EditingChromeModel,
  editingChromeModelKey,
} from "./layout/modelChannels";
export type EditingOptions<TRow> = Omit<
  TableEditingOptions<TRow>,
  | "rows"
  | "columns"
  | "rowKey"
  | "onCellEdit"
  | "onRowEdit"
  | "onBatchEdit"
  | "rowEditing"
  | "batchEditing"
> & { readonly rowEditIcons?: RowEditIcons };
/** One stable model factory shared by all three independently named editing features. */
function useEditing<TRow>(context: FeatureMountContext<TRow>): void {
  // Editing only consumes the row-free editor registry; keep its projection stable.
  const editorHost = computed(() => ({
    ...context.featureHost.value,
    columnMenuActions: [],
    contextMenuItems: [],
  }));
  const model = useTableEditing(
    () => {
      const options = context.options.value;
      const labels = context.table.labels.value;
      return {
        ...options,
        rows:
          context.rowInventory?.value.loadedRows ?? context.table.rows.value,
        columns: context.table.allColumns.value,
        rowKey: context.table.rowKey,
        featureHost: editorHost.value,
        conflictLabels: {
          message: labels.editConflict,
          keepMine: labels.keepMine,
          takeTheirs: labels.takeTheirs,
          theirsValue: labels.theirsValue,
        },
      };
    },
    { active: context.active }
  );
  // The row factory is one function for the table's life: a row hands it the
  // editing view it draws with, so the factory does not change with every
  // edit and every row is not handed new props.
  const rowEditIcons = computed(
    () => context.options.value.rowEditIcons as RowEditIcons | undefined
  );
  const rowFactory: NonNullable<EditingChromeModel<TRow>["row"]> = (
    row,
    rowId,
    actions,
    editing = model.bundle.value
  ) => {
    const rowEditing = editing.rowEditing!;
    const trigger = resolveRowEditTrigger(actions, rowEditing, row, rowId);
    return {
      actions: trigger.actions,
      props: {
        rowEditing,
        row,
        rowId,
        labels: context.table.labels.value,
        conflict: rowEditConflict(editing, rowId),
        showBegin: trigger.showBegin,
        icons: rowEditIcons.value,
      },
    };
  };
  const rowEditingOn = computed(
    () => model.bundle.value.rowEditing !== undefined
  );
  const chrome = computed<EditingChromeModel<TRow>>(() => {
    const bundle = model.bundle.value;
    return {
      row: rowEditingOn.value ? rowFactory : undefined,
      batch: bundle.batch
        ? {
            batch: bundle.batch,
            contested: bundle.conflict?.anyContested,
            labels: context.table.labels.value,
          }
        : undefined,
    };
  });
  watch(
    [context.root, context.active, () => context.options.value.editActivation],
    ([root, live, activation], _old, onCleanup) => {
      if (root && live) onCleanup(openEditorFromCell(root, activation));
    },
    { immediate: true, flush: "sync" }
  );
  watch(
    model.bundle,
    (value) => context.state.set(editingModelKey<TRow>(), value),
    { immediate: true, flush: "sync" }
  );
  watch(
    model.history,
    (value) => context.state.set(editHistoryModelKey<TRow>(), value),
    { immediate: true, flush: "sync" }
  );
  watch(
    chrome,
    (value) => context.state.set(editingChromeModelKey<TRow>(), value),
    { immediate: true, flush: "sync" }
  );
}
/** The row is the table's own when the feature is written inside it. @public */
export function editing<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function editing<TRow>(
  onCellEdit: NonNullable<TableEditingOptions<TRow>["onCellEdit"]>,
  extras?: EditingOptions<TRow>
): TableFeature<TRow>;
export function editing<TRow>(
  onCellEdit: NonNullable<TableEditingOptions<TRow>["onCellEdit"]>,
  extras: EditingOptions<TRow> = {}
): TableFeature<TRow> {
  const base = coreEditing<TRow>(onCellEdit, extras);
  return {
    id: base.id,
    labels: base.labels,
    contrast: base.contrast,
    apply: (input) => ({ ...base.apply?.(input), editingModel: useEditing }),
    requiredSlots: [EDITABLE_CELL],
  };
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
  const base = coreRowEditing<TRow>(onRowEdit, extras);
  return {
    id: base.id,
    labels: base.labels,
    contrast: base.contrast,
    apply: (input) => ({ ...base.apply?.(input), editingModel: useEditing }),
    requiredSlots: [EDITABLE_CELL, ROW_EDIT_ACTIONS],
  };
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
  const base = coreBatchEditing<TRow>(onBatchEdit, extras);
  return {
    id: base.id,
    labels: base.labels,
    contrast: base.contrast,
    apply: (input) => ({ ...base.apply?.(input), editingModel: useEditing }),
    requiredSlots: [EDITABLE_CELL, BATCH_EDIT_BAR],
  };
}
export function undoRedoButtons(): StaticTableFeature {
  return {
    ...coreUndoRedoButtons(),
    renders: [
      toolbarEntry((entry) => {
        const history = entry.read(editHistoryModelKey<unknown>());
        const { labels, classNames } = entry.presentation;
        const buttons = history
          ? undoRedoToolbarProps(true, history, labels)
          : {};
        return buttons.onUndo
          ? entry.draw(UNDO_REDO_CONTROL, { ...buttons, labels, classNames })
          : null;
      }),
    ],
    requiredSlots: [UNDO_REDO_CONTROL],
  };
}
export function dirtyIndicators(): StaticTableFeature {
  return coreDirtyIndicators();
}
export function editHistory(
  options: boolean | EditHistoryOptions = true
): StaticTableFeature {
  return coreEditHistory(options);
}
export type { ColumnDef } from "./columnDef";
export * from "./editing/editableCellChrome";
export * from "./editing/editingModels";
export type {
  BatchEditBarProps,
  RowEditActionsProps,
} from "./editing/rowEditChrome";
export * from "./editing/rowEditChrome";
export { editingModelKey } from "./editing/rowEditor";
export type { StaticTableFeature, TableFeature } from "./features/tableFeature";
export type { EditingChromeModel } from "./layout/modelChannels";
export {
  batchEditBarSlotKey,
  editableCellSlotKey,
  editHistoryModelKey,
  editingChromeModelKey,
  rowEditActionsSlotKey,
} from "./layout/modelChannels";
export type { ExternalStoreOptions } from "./store";
export type {
  BatchEditingState,
  BatchRowEdit,
  CellEditHandler,
  CellEditingState,
  CellSaveState,
  DisplayValue,
  EditableCellController,
  EditableColumnLike,
  EditHistoryState,
  EditingBundle,
  EditValidationState,
  RowEditingState,
} from "@adapttable/core";
export type {
  CellConflictAsk,
  EditCommitSnapshot,
  EditCommitValidationFailure,
  BatchEditStoreOptions as UseBatchEditingOptions,
  CellEditSessionOptions as UseCellEditingOptions,
  CellSaveStoreOptions as UseCellSaveStateOptions,
  EditHistoryControllerOptions as UseEditHistoryOptions,
  EditValidationStoreOptions as UseEditValidationOptions,
  RowEditStoreOptions as UseRowEditingOptions,
} from "@adapttable/core";
export type {
  CustomCellEditorConflict,
  CustomCellEditorCtrl,
} from "@adapttable/core";
export type { RowEditIcons } from "@adapttable/core/binding";
export { formatMultiDraft, readMultiDraft } from "@adapttable/core/editing";

/** Public feature signatures share the binding's nameable member types. */
export { UNDO_REDO_CONTROL } from "./actions/contracts";
export type { HistoryButtonsChromeProps } from "./actions/simpleChrome";
export { HistoryButtonsChrome } from "./actions/simpleChrome";
