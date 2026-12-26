/**
 * The dirty marks of a save that covers more than one cell: a row's form or a
 * batch. Each changed cell is marked as it is sent and settles when the host
 * has saved it, as a cell edited on its own does.
 */

import type { BatchRowEdit, DirtyCellState } from "@adapttable/core";
import { trackDirtyCell } from "@adapttable/core/binding";
import { createCellSaveStore } from "@adapttable/core/editing";
import { useCallback, useState } from "react";

import { useRowRekeyMoves } from "../hooks/useRowRekeyMoves";

/** Follows a save's cells to its end and hands the host's answer on. */
export type UnitSaveTracker = (
  edits: readonly BatchRowEdit<unknown>[],
  result: unknown
) => unknown;

/** Mark what a unit saves until the host settles it. */
export function useUnitSaves({
  mark,
  confirm,
}: Pick<DirtyCellState, "mark" | "confirm">): UnitSaveTracker {
  // Its own store: the cells' save state stays about single cells, and a unit
  // shows a refused save itself.
  const [saves] = useState(() => createCellSaveStore<unknown>({}));
  useRowRekeyMoves(saves);
  return useCallback(
    (edits, result) => {
      for (const { row, rowId, patch } of edits) {
        for (const [columnKey, attempted] of Object.entries(patch)) {
          trackDirtyCell({ mark, confirm }, saves, {
            rowId,
            columnKey,
            previous: row,
            attempted,
            result,
          });
        }
      }
      return result;
    },
    [saves, mark, confirm]
  );
}
