/**
 * The validators a paste or a fill has to pass.
 *
 * An inline commit asks the column's `validate`, then the table's
 * `validateRow`, before the host hears of the value. A batch gesture writes
 * through the same channel, so it asks the same questions — of every cell at
 * once, and with every accepted cell of a row applied before that row is
 * judged, since a paste can move a start and an end date together.
 */
import type { ColumnMetadata } from "../contracts/columns";
import { proposedRow } from "../editing/editCommitLifecycle";
import type { EditingOptions } from "../editing/editContracts";
import { readCellValue } from "../editing/editHistory";
import { observeEdit } from "../editing/editSession";
import { isThenable } from "../editing/storePlumbing";
import type { CellEdit } from "./cellEdits";

/** The host's edit rules, as the editing feature takes them. */
export type CellEditRules<TRow> = Pick<
  EditingOptions<TRow>,
  "validateRow" | "applyEdit" | "onValidationFail"
>;

/** What {@link admitCellEdits} judges with. */
export interface AdmitCellEditsOptions<TRow> {
  readonly columns: readonly ColumnMetadata<TRow>[];
  readonly rules: CellEditRules<TRow>;
  readonly getRowId?: (row: TRow) => string;
}

type Answer<T> = T | PromiseLike<T>;

/** Go on once every answer is in — in the same tick when none is a promise. */
function whenAll<T, R>(
  answers: readonly Answer<T>[],
  next: (answers: readonly T[]) => Answer<R>
): Answer<R> {
  return answers.some((answer) => isThenable(answer))
    ? Promise.all(answers).then(next)
    : next(answers as readonly T[]);
}

/** Drop the cells their own column refuses. */
function admitCells<TRow>(
  edits: readonly CellEdit<TRow>[],
  { columns, rules, getRowId }: AdmitCellEditsOptions<TRow>
): Answer<readonly CellEdit<TRow>[]> {
  const byKey = new Map(columns.map((column) => [column.key, column]));
  const answers = edits.map((edit) =>
    byKey.get(edit.columnKey)?.validate?.(edit.value, edit.row)
  );
  return whenAll(answers, (messages) =>
    edits.filter((edit, index) => {
      const error = messages[index];
      if (error === undefined) return true;
      const column = byKey.get(edit.columnKey);
      observeEdit(rules.onValidationFail, {
        row: edit.row,
        rowId: getRowId?.(edit.row) ?? "",
        columnKey: edit.columnKey,
        value: edit.value,
        previousValue: column && readCellValue(edit.row, column),
        unit: "cell",
        error,
      });
      return false;
    })
  );
}

/** Drop every cell of a row the table's rule refuses. */
function admitRows<TRow>(
  edits: readonly CellEdit<TRow>[],
  { rules, getRowId }: AdmitCellEditsOptions<TRow>
): Answer<readonly CellEdit<TRow>[]> {
  const { validateRow, applyEdit } = rules;
  if (!validateRow) return edits;
  const patches = new Map<TRow, Record<string, unknown>>();
  for (const { row, columnKey, value } of edits) {
    patches.set(row, { ...patches.get(row), [columnKey]: value });
  }
  const rows = [...patches];
  const answers = rows.map(([row, patch]) =>
    validateRow(proposedRow(row, patch, applyEdit))
  );
  return whenAll(answers, (verdicts) => {
    const refused = new Set<TRow>();
    rows.forEach(([row, patch], index) => {
      const verdict = verdicts[index];
      const failures =
        typeof verdict === "string"
          ? [["", verdict] as const]
          : Object.entries(verdict ?? {});
      for (const [columnKey, error] of failures) {
        refused.add(row);
        observeEdit(rules.onValidationFail, {
          row,
          rowId: getRowId?.(row) ?? "",
          columnKey,
          value: patch,
          previousValue: row,
          unit: "row",
          error,
        });
      }
    });
    return edits.filter((edit) => !refused.has(edit.row));
  });
}

/**
 * The edits every validator allows. A refused cell is left out and the rest go
 * on, as a cell in a read-only column is; a refused row loses all its cells,
 * since the rule judged them together. Answers in the same tick unless a
 * validator is async.
 */
export function admitCellEdits<TRow>(
  edits: readonly CellEdit<TRow>[],
  options: AdmitCellEditsOptions<TRow>
): Answer<readonly CellEdit<TRow>[]> {
  const admitted = admitCells(edits, options);
  return isThenable(admitted)
    ? Promise.resolve(admitted).then((cells) => admitRows(cells, options))
    : admitRows(admitted, options);
}
