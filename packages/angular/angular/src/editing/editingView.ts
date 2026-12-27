/**
 * What a table draws for editing: each cell's editable props, the row-edit
 * controls and the batch bar. The editing features bring it with the editing
 * state, so a table without them never loads it.
 */
import type { RowAction, TableLabels } from "@adapttable/core";
import type {
  BatchEditBarProps,
  EditableCellSlotProps,
  RowEditActionsProps,
} from "@adapttable/core/binding";
import {
  resolveRowEditTrigger,
  rowEditConflict,
} from "@adapttable/core/editing";
import { computed, type Signal } from "@angular/core";

import type { DataTable } from "../dataTable";
import type { EditableCellEditing } from "./editableCellController";

/**
 * What a table draws for editing, from the editing features.
 *
 * @public
 */
export interface EditingView {
  /** The values of the options the editing state is made with, in one order. */
  readonly optionValues: (
    options: Readonly<Record<string, unknown>>
  ) => readonly unknown[];
  /**
   * The `EDITABLE_CELL` props of every cell in the body window, keyed
   * `rowId:columnKey`.
   */
  readonly editableCells: <TRow>(options: {
    readonly table: Pick<DataTable<TRow>, "columns" | "labels">;
    readonly editing: Signal<EditableCellEditing<TRow>>;
    readonly rows: Signal<
      readonly { readonly row: TRow; readonly index: number }[]
    >;
    readonly drawnRows: Signal<readonly TRow[]>;
    readonly rowKey: Signal<(row: TRow) => string>;
  }) => Signal<ReadonlyMap<string, EditableCellSlotProps<unknown>>>;
  /** One row's edit controls and the host's actions beside them. */
  readonly editedRowControls: <TRow>(
    editing: EditableCellEditing<TRow>,
    options: {
      readonly actions: RowAction<TRow>[] | undefined;
      readonly labels: Required<TableLabels>;
      readonly row: TRow;
      readonly rowId: string;
      /** Draws the table at once, as a host action opens the row's form. */
      readonly draw?: () => void;
    }
  ) => {
    readonly rowEdit: RowEditActionsProps<unknown> | undefined;
    readonly actions: readonly RowAction<TRow>[];
  };
  /** The batch bar's props while edits are collected into one save. */
  readonly batchBar: <TRow>(
    editing: Signal<EditableCellEditing<TRow>>,
    labels: Signal<Required<TableLabels>>
  ) => Signal<BatchEditBarProps<TRow> | undefined>;
}

/**
 * The options the editing state is made with. While they stay the same value
 * the state, and an open draft in it, outlasts a features array declared anew.
 */
const EDITING_OPTIONS: readonly string[] = [
  "onCellEdit",
  "rowEditing",
  "onRowEdit",
  "batchEditing",
  "onBatchEdit",
  "dirtyIndicators",
  "onDirtyChange",
  "onEditStart",
  "onEditCancel",
  "onEditCommit",
  "validateRow",
  "applyEdit",
  "onEditRollback",
  "formatEditError",
  "onEditError",
  "rowEditIcons",
  "onValidationFail",
  "editActivation",
];

const optionValues: EditingView["optionValues"] = (options) =>
  EDITING_OPTIONS.map((name) => options[name]);

// A computed map keeps each object the same between change-detection passes, so
// a slot's props change only when editing, the rows or the columns do.
const editableCells: EditingView["editableCells"] = (options) =>
  computed(() => {
    const { table } = options;
    const editing = options.editing();
    const labels = table.labels();
    const rows = options.drawnRows();
    const columns = table.columns();
    const rowKey = options.rowKey();
    const cells = new Map<string, EditableCellSlotProps<unknown>>();
    for (const entry of options.rows()) {
      const rowId = rowKey(entry.row);
      for (const column of columns) {
        const props = {
          editing,
          row: entry.row,
          column,
          rowId,
          rowIndex: entry.index,
          rows,
          columns,
          rowKey,
          editLabel: labels.editCell,
          undoLabel: labels.undoEdit,
        };
        cells.set(`${rowId}:${column.key}`, props);
      }
    }
    return cells;
  });

// A host action that opens the row takes the begin control's place.
const editedRowControls: EditingView["editedRowControls"] = (
  editing,
  { actions, labels, row, rowId, draw }
) => {
  const { rowEditing } = editing;
  const trigger = resolveRowEditTrigger(
    actions,
    rowEditing && {
      isEditing: rowEditing.isEditing,
      // The next key, however soon, is typed into the first field.
      begin: (opened, id) => {
        rowEditing.begin(opened, id);
        draw?.();
      },
    },
    row,
    rowId
  );
  return {
    rowEdit: rowEditing && {
      rowEditing,
      row,
      rowId,
      showBegin: trigger.showBegin,
      icons: editing.rowEditIcons,
      conflict: rowEditConflict(editing, rowId),
      labels,
    },
    actions: trigger.actions,
  };
};

const batchBar: EditingView["batchBar"] = (editing, labels) =>
  computed(() => {
    const { batch, conflict } = editing();
    return (
      batch && { batch, contested: conflict?.anyContested, labels: labels() }
    );
  });

/**
 * Draws editing on a table, filed by the editing features.
 *
 * @public
 */
export const EDITING_VIEW_CODE: EditingView = {
  optionValues,
  editableCells,
  editedRowControls,
  batchBar,
};
