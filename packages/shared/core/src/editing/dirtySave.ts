/**
 * The dirty mark of a cell whose value is on its way to the host.
 */
import type { DirtyCellState } from "./dirtyCells";
import type { CellSaveState } from "./editableCell";

/**
 * Mark a cell as it is sent, and clear the mark once the host has kept the
 * value. A refused save keeps its mark: the value is still at risk until the
 * reader undoes it or tries again.
 *
 * @param dirty - The table's marks, when it keeps them.
 * @param saves - Follows the save, when something does.
 * @param save - The cell, and what the host answered.
 *
 * @public
 */
export function trackDirtyCell<TRow>(
  dirty: Pick<DirtyCellState, "mark" | "confirm"> | undefined,
  saves: Pick<CellSaveState<TRow>, "track"> | undefined,
  save: Omit<Parameters<CellSaveState<TRow>["track"]>[0], "onSaved">
): void {
  const { columnKey } = save;
  let { rowId } = save;
  dirty?.mark(rowId, columnKey);
  if (!saves) return;
  void saves
    .track({
      ...save,
      onSaved: (id) => {
        rowId = id;
      },
    })
    .then((saved) => {
      if (saved) dirty?.confirm(rowId, columnKey);
    });
}
