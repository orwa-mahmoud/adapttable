/**
 * The grid is one Tab stop, so the active cell has to stay a cell that is
 * drawn. When a page, a filter or a hidden column takes it away, the nearest
 * cell left becomes the stop.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createGridFocusController,
  type GridFocusControllerOptions,
} from "./gridFocusController";

afterEach(() => document.body.replaceChildren());

interface Row {
  id: string;
}

const options = (
  rowCount: number,
  patch: Partial<GridFocusControllerOptions<Row>> = {}
): GridFocusControllerOptions<Row> => ({
  enabled: true,
  rows: Array.from({ length: rowCount }, (_, i) => ({
    id: String(i + (patch.firstRowIndex ?? 0)),
  })),
  columns: [{ key: "a" }, { key: "b" }, { key: "c" }],
  rowCount,
  getRowId: (row) => row.id,
  ...patch,
});

function gridAt(row: number, col: number) {
  const grid = createGridFocusController(options(5));
  grid.trackFocus({ row, col });
  const redraw = (next: GridFocusControllerOptions<Row>) => {
    grid.configure(next);
    grid.syncFocus();
    return grid.getSnapshot().active;
  };
  return { grid, redraw };
}

describe("the active cell after its row or column leaves", () => {
  it("moves to the last row left when the rows shrink", () => {
    expect(gridAt(4, 1).redraw(options(2))).toEqual({ row: 1, col: 1 });
  });

  it("moves into the page that is loaded, in either direction", () => {
    const { redraw } = gridAt(4, 1);
    const page = (firstRowIndex: number) =>
      redraw(options(5, { firstRowIndex, rowCount: 15 }));
    expect(page(10)).toEqual({ row: 10, col: 1 });
    expect(page(0)).toEqual({ row: 4, col: 1 });
  });

  it("moves to the last column left when its column is hidden", () => {
    expect(
      gridAt(1, 2).redraw(options(5, { columns: [{ key: "a" }] }))
    ).toEqual({ row: 1, col: 0 });
  });

  it("waits for rows while there are none to move to", () => {
    const { redraw } = gridAt(4, 0);
    expect(redraw(options(0))).toEqual({ row: 4, col: 0 });
    expect(redraw(options(3))).toEqual({ row: 2, col: 0 });
  });

  it("never lands on a cell covered by a span", () => {
    // The last row's last two columns sit under a cell that starts at 0:1.
    const isCoveredCell = ({ row, col }: { row: number; col: number }) =>
      col > 0 && !(row === 0 && col === 1);
    expect(gridAt(4, 1).redraw(options(2, { isCoveredCell }))).toEqual({
      row: 0,
      col: 1,
    });
    expect(gridAt(4, 2).redraw(options(2, { isCoveredCell }))).toEqual({
      row: 0,
      col: 1,
    });
  });

  it("leaves an active cell that is still there alone", () => {
    const { grid, redraw } = gridAt(1, 1);
    const listener = vi.fn();
    grid.subscribe(listener);
    expect(redraw(options(3))).toEqual({ row: 1, col: 1 });
    expect(listener).not.toHaveBeenCalled();
  });

  it("leaves a move that is still waiting for its row alone", () => {
    const { grid, redraw } = gridAt(0, 0);
    grid.focusCell({ row: 7, col: 0 });
    expect(redraw(options(5))).toEqual({ row: 7, col: 0 });
  });
});

describe("DOM focus when the focused cell leaves", () => {
  function drawn() {
    const root = document.createElement("div");
    document.body.append(root);
    const { grid, redraw } = gridAt(4, 0);
    grid.attach(root);
    const cells = Array.from({ length: 5 }, (_, row) => {
      const cell = document.createElement("button");
      cell.setAttribute("data-grid-cell", `${row}:0`);
      root.append(cell);
      return cell;
    });
    cells[4]!.focus();
    return { redraw, cells };
  }

  it("follows to the nearest cell when focus was lost with it", () => {
    const { redraw, cells } = drawn();
    cells.slice(2).forEach((cell) => cell.remove());
    redraw(options(2));
    expect(document.activeElement).toBe(cells[1]);
  });

  it("stays on the control the reader is using", () => {
    const { redraw, cells } = drawn();
    const next = document.createElement("button");
    document.body.append(next);
    next.focus();
    cells.slice(2).forEach((cell) => cell.remove());
    expect(redraw(options(2))).toEqual({ row: 1, col: 0 });
    expect(document.activeElement).toBe(next);
  });
});
