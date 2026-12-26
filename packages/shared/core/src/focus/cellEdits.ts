/**
 * What a batch gesture commits, and who receives it.
 *
 * Paste and fill both write many cells at once, and both do it as ORDINARY
 * edits: the same shape an inline commit produces, through the same handler.
 * That is deliberate — anything later wrapped around single-cell editing
 * (validation, async saves, conflict handling) covers a batch without the
 * batch knowing it exists, and there is never a second half-maintained
 * editing route to keep in step.
 */
import type { ColumnMetadata } from "../contracts/columns";
import { parseColumnDraft, resolveCellEditor } from "../editing/cellEditing";
import { isThenable } from "../editing/storePlumbing";

/**
 * One cell written — exactly what an inline commit writes.
 *
 * @public
 */
export interface CellEdit<TRow> {
  /** The row being written. */
  row: TRow;
  /** Which column, by key. */
  columnKey: string;
  /**
   * The value to commit, read the way an inline commit reads a draft: through
   * the column's `parseValue`, else its editor's own parse.
   */
  value: unknown;
}

/**
 * The text a column's editor could hold for pasted or filled text, or
 * `undefined` when it could hold none.
 *
 * A number or a checkbox cannot be typed wrong, so its parse reads anything
 * unknown as empty or off. Text from a clipboard can be anything: read that
 * way, `n/a` would erase the number under it. A spreadsheet also writes its
 * booleans in capitals.
 */
function draftFromText<TRow>(
  column: ColumnMetadata<TRow>,
  text: string
): string | undefined {
  if (column.parseValue) return text;
  const editor = resolveCellEditor(column);
  if (editor === "number") {
    return Number.isFinite(Number(text)) ? text : undefined;
  }
  if (editor === "boolean") {
    const flag = text.trim().toLowerCase();
    return ["true", "false", ""].includes(flag) ? flag : undefined;
  }
  return text;
}

/**
 * The edit that text makes of a cell — what typing it would commit — as a list
 * so a caller can flatten it: empty when the column's editor cannot hold the
 * text, which leaves the cell as it was.
 */
export function cellEditFromText<TRow>(
  column: ColumnMetadata<TRow>,
  row: TRow,
  text: string
): CellEdit<TRow>[] {
  const draft = draftFromText(column, text);
  if (draft === undefined) return [];
  return [
    { row, columnKey: column.key, value: parseColumnDraft(column, draft, row) },
  ];
}

/**
 * Resolve who receives a batch of edits.
 *
 * A table that can already be edited can already be pasted into and filled:
 * with no batch handler, each edit goes through `onCellEdit`, the exact call
 * an inline commit makes. The batch handler exists for hosts that want the
 * whole set at once — one server round trip, one undo entry — and takes
 * precedence when given.
 *
 * @typeParam TRow - The row type.
 * @param batch - The host's batch handler, when it has one.
 * @param onCellEdit - The ordinary inline-edit channel.
 * @returns The handler, or `undefined` when the table takes no edits at all —
 *   which leaves the gesture's key or drag to the browser.
 *
 * @public
 */
export function batchEditHandler<TRow>(
  batch: ((edits: CellEdit<TRow>[]) => unknown) | undefined,
  onCellEdit:
    ((row: TRow, key: string, nextValue: unknown) => unknown) | undefined
): ((edits: CellEdit<TRow>[]) => unknown) | undefined {
  if (batch) return batch;
  if (!onCellEdit) return undefined;
  return (edits) => {
    const pending: Promise<unknown>[] = [];
    try {
      for (const edit of edits) {
        const result: unknown = onCellEdit(
          edit.row,
          edit.columnKey,
          edit.value
        );
        if (isThenable(result)) pending.push(Promise.resolve(result));
      }
    } catch (error) {
      // Earlier cells may already be saving when a later callback throws.
      // Observe their outcomes while preserving the synchronous failure.
      void Promise.allSettled(pending);
      throw error;
    }
    if (pending.length > 0) return Promise.all(pending).then(() => undefined);
  };
}
