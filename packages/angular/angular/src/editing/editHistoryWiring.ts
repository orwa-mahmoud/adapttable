/**
 * What joins an edit history to a table: its inputs from the table's options,
 * the save callbacks that record, and the undo and redo buttons' state.
 * `editHistory()` brings it with the history, so a table without one never
 * loads it.
 */
import type { TableLabels } from "@adapttable/core";
import { undoRedoToolbarProps } from "@adapttable/core/binding";
import { computed, type Injector, type Signal } from "@angular/core";

import type { DataTable } from "../dataTable";
import type { EditHistoryImplementation } from "../featureImplementations";
import { keepFocusBeside } from "../focus/focusNear";
import type { UndoRedoToolbar } from "../layout/toolbarState";
import type { EditHistoryOptions, injectEditHistory } from "./editHistory";
import type {
  BatchEditHandler,
  CellEditHandler,
  RowEditHandler,
} from "./editing";

type Options = Readonly<Record<string, unknown>>;

/** The history one table holds. */
type TableHistory<TRow> = ReturnType<typeof injectEditHistory<TRow>>;

/**
 * What joins an edit history to a table. The table reads it from
 * `EditHistoryImplementation`.
 *
 * @public
 */
export interface EditHistoryWiring {
  /** The table's history, while its options ask for one. */
  readonly historyFor: <TRow>(
    implementation: EditHistoryImplementation,
    options: Readonly<Record<string, unknown>>,
    live: Signal<Readonly<Record<string, unknown>>>,
    table: DataTable<TRow>,
    injector: Injector
  ) => ReturnType<typeof injectEditHistory<TRow>> | undefined;
  /** The editing options whose saves the history records. */
  readonly recordedOptions: <TRow>(
    implementation: EditHistoryImplementation,
    options: Readonly<Record<string, unknown>>,
    history: ReturnType<typeof injectEditHistory<TRow>>,
    rowKey: (row: TRow) => string
  ) => Readonly<Record<string, unknown>>;
  /** What the undo and redo buttons read, when the host asked for them. */
  readonly toolbarFor: <TRow>(
    history: ReturnType<typeof injectEditHistory<TRow>>,
    wanted: boolean,
    labels: Signal<Required<TableLabels>>,
    injector: Injector
  ) => Signal<UndoRedoToolbar>;
}

/**
 * The table's history, while the options ask for one.
 *
 * @param implementation - The composed history.
 * @param options - The options that outlast a declaration.
 * @param live - Reads the options as they are now.
 * @param table - The table whose edits are recorded.
 * @param injector - The injector the history lives in.
 * @returns The history, or `undefined` while it is off.
 */
function historyFor<TRow>(
  implementation: EditHistoryImplementation,
  options: Options,
  live: Signal<Options>,
  table: DataTable<TRow>,
  injector: Injector
): TableHistory<TRow> | undefined {
  if (options.editHistory === undefined || options.editHistory === false)
    return undefined;
  return implementation.inject<TRow>(
    computed(() => ({
      editHistory: live().editHistory as
        boolean | EditHistoryOptions | undefined,
      columns: table.allColumns(),
      getRowId: table.rowKey,
      onCellEdit: options.onCellEdit as CellEditHandler<TRow> | undefined,
    })),
    { injector }
  );
}

/**
 * The editing options whose saves record inline, row and batch writes as
 * their respective core gestures.
 *
 * @param implementation - The composed history.
 * @param options - The options that outlast a declaration.
 * @param history - The table's history.
 * @param rowKey - A row's id.
 * @returns The options to edit with.
 */
function recordedOptions<TRow>(
  implementation: EditHistoryImplementation,
  options: Options,
  history: TableHistory<TRow>,
  rowKey: (row: TRow) => string
): Options {
  // An undo goes back through the cell channel: without one there is nothing
  // to record for.
  if (!options.onCellEdit) return options;
  const onRowEdit = options.onRowEdit as RowEditHandler<TRow> | undefined;
  return {
    ...options,
    onCellEdit: history().onCellEdit,
    onRowEdit:
      onRowEdit &&
      ((row: TRow, patch: Parameters<RowEditHandler<TRow>>[1]) =>
        implementation.batchGesture<TRow>(
          () => onRowEdit(row, patch),
          history().history.record
        )?.([{ row, rowId: rowKey(row), patch }])),
    onBatchEdit: implementation.batchGesture(
      options.onBatchEdit as BatchEditHandler<TRow> | undefined,
      history().history.record
    ),
  };
}

/** What the toolbar's undo and redo buttons read, when the host asked for them. */
function toolbarFor<TRow>(
  history: TableHistory<TRow>,
  wanted: boolean,
  labels: Signal<Required<TableLabels>>,
  injector: Injector
): Signal<UndoRedoToolbar> {
  // The press that uses up the last change disables its own button.
  const pressed = (run: (() => void) | undefined) =>
    run &&
    (() => {
      keepFocusBeside(injector);
      run();
    });
  return computed(() => {
    const props = undoRedoToolbarProps(wanted, history().history, labels());
    return {
      ...props,
      onUndo: pressed(props.onUndo),
      onRedo: pressed(props.onRedo),
      labels: labels(),
    };
  });
}

/** Joins an edit history to a table. */
export const EDIT_HISTORY_WIRING: EditHistoryWiring = {
  historyFor,
  recordedOptions,
  toolbarFor,
};
