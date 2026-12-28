/**
 * When find moves the grid.
 *
 * Walking to a match takes the reader there. Typing makes the match the grid's
 * position, selected and one Tab away, and leaves focus where it is: the next
 * letter belongs to the find box. Rows arriving move nothing, since nobody
 * walked.
 */
import { type CellRange, singleCellRange } from "../focus/cellRange";
import { type GridCell, sameGridCell } from "../focus/gridFocus";
import { focusedElement } from "../utils/focusedElement";
import type { FindInTableState } from "./findBarContract";

/**
 * The part of the find state that decides where the grid goes.
 *
 * @public
 */
export type FindFocusState = Pick<
  FindInTableState,
  "open" | "query" | "current" | "walk"
>;

/**
 * The grid a walk moves.
 *
 * @public
 */
export interface FindFocusGrid {
  /** Move the grid's focus to a cell. */
  readonly focusCell: (cell: GridCell) => void;
  /** Make a cell the grid's position without moving the page's focus. */
  readonly trackFocus?: (cell: GridCell) => void;
  /** Select a rectangle of cells. */
  readonly selectRange: (range: CellRange | null) => void;
}

/** Whether nothing on the page holds focus, as after its element left. */
function focusIsLost(): boolean {
  return typeof document !== "undefined" && focusedElement() === document.body;
}

/**
 * Follow one table's find with its grid. Call the result after each render
 * that changes the find state. A step focuses and selects its match once, a
 * typed query makes its match the selected position, and a bar that closes
 * under the reader's focus hands it to the last match. A state with no `walk`
 * focuses its match on every call.
 *
 * @returns The follower.
 *
 * @public
 */
export function createFindFocus(): (
  find: FindFocusState,
  grid: FindFocusGrid
) => void {
  let walked = 0;
  let typed = "";
  let last: GridCell | null = null;
  return ({ open, query, current, walk }, grid) => {
    const before = last;
    const typing = open && walk === 0 && query !== typed;
    typed = query;
    last = open ? current : null;

    let target: GridCell | null = null;
    if (walk === undefined) target = current;
    else if (!open) target = before && focusIsLost() ? before : null;
    else if (walk !== 0 && walk !== walked && current) {
      walked = walk;
      target = current;
    }
    if (target) {
      // A new object: a cell the grid already stands on takes focus again.
      const cell = { ...target };
      grid.focusCell(cell);
      grid.selectRange(singleCellRange(cell));
    } else if (typing && current && !sameGridCell(current, before)) {
      grid.trackFocus?.(current);
      grid.selectRange(singleCellRange(current));
    }
  };
}
