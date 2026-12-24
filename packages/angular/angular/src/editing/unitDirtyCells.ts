/**
 * Unsaved marks for the edits a row or a batch saves together.
 */
import type { DirtyCellState } from "@adapttable/core";
import {
  type BatchRowEdit,
  createCellSaveStore,
  readCellValue,
} from "@adapttable/core/editing";
import type { Injector, Signal } from "@angular/core";

import type { ColumnDef } from "../columnDef";
import { followRowRekeyMoves, tableStoreOf } from "../tableStore";

/**
 * Marks every cell a save sends, and takes a mark away once the host has kept
 * the value. A save the host refuses leaves its marks.
 *
 * @param options - The table's marks and columns.
 * @returns What to call with the edits sent and what the host answered.
 */
export function trackUnitEdits<TRow>(options: {
  readonly dirty: Signal<DirtyCellState>;
  readonly columns: Signal<readonly ColumnDef<TRow>[]>;
  readonly injector: Injector;
}): (edits: readonly BatchRowEdit<TRow>[], result: unknown) => void {
  const { dirty, columns, injector } = options;
  const saves = createCellSaveStore<TRow>(
    {},
    { store: tableStoreOf(injector) }
  );
  // Where each edit being saved now lives: a rekey moves its row while the
  // host is still answering.
  const pending = new Set<{ rowId: string }>();
  followRowRekeyMoves(injector, {
    rekey: (moves) => {
      for (const edit of pending)
        edit.rowId = moves.ids.get(edit.rowId) ?? edit.rowId;
    },
  });
  const trackCell = async (
    { row, rowId }: BatchRowEdit<TRow>,
    columnKey: string,
    attempted: unknown,
    result: unknown
  ): Promise<void> => {
    const column = columns().find((item) => item.key === columnKey);
    const edit = { rowId };
    pending.add(edit);
    dirty().mark(rowId, columnKey);
    const saved = await saves.track({
      rowId,
      columnKey,
      previous: row,
      attempted,
      previousValue: column ? readCellValue(row, column) : undefined,
      result,
    });
    pending.delete(edit);
    if (saved) dirty().confirm(edit.rowId, columnKey);
  };
  return (edits, result) => {
    for (const edit of edits)
      for (const [columnKey, value] of Object.entries(edit.patch))
        void trackCell(edit, columnKey, value, result);
  };
}
