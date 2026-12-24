/**
 * Unsaved marks for the edits a row or a batch saves together.
 */
import type { DirtyCellState } from "@adapttable/core";
import { trackDirtyCell } from "@adapttable/core/binding";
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
  followRowRekeyMoves(injector, saves);
  const marks: Pick<DirtyCellState, "mark" | "confirm"> = {
    mark: (rowId, columnKey) => dirty().mark(rowId, columnKey),
    confirm: (rowId, columnKey) => dirty().confirm(rowId, columnKey),
  };
  return (edits, result) => {
    for (const { row, rowId, patch } of edits)
      for (const [columnKey, attempted] of Object.entries(patch)) {
        const column = columns().find((item) => item.key === columnKey);
        trackDirtyCell(marks, saves, {
          rowId,
          columnKey,
          previous: row,
          attempted,
          previousValue: column ? readCellValue(row, column) : undefined,
          result,
        });
      }
  };
}
