/**
 * The focused cell and the selection stay on their rows when a live change
 * puts other rows at the numbers they had.
 */
import { afterEach, expect, it, vi } from "vitest";

import type { ColumnModel } from "../contracts/columns";
import {
  createGridFocusController,
  type GridFocusControllerOptions,
  type GridKeyEvent,
} from "./gridFocusController";
import { GRID_CELL_ATTR, gridCellAttr } from "./gridNavigation";
import { isGridColumnSelected } from "./gridRange";

interface Row {
  id: string;
}

const row = (id: string): Row => ({ id });
const COLUMNS: ColumnModel<Row>[] = [
  { key: "id", header: "Id", accessor: (item) => item.id },
];

const options = (
  rows: Row[],
  overrides: Partial<GridFocusControllerOptions<Row>> = {}
): GridFocusControllerOptions<Row> => ({
  enabled: true,
  rowCount: rows.length,
  rows,
  columns: COLUMNS,
  getRowId: (item) => item.id,
  ...overrides,
});

/** A grid over `rows`, and a way to hand it the rows after a live change. */
function grid(
  rows: Row[],
  overrides: Partial<GridFocusControllerOptions<Row>> = {}
) {
  const controller = createGridFocusController(options(rows, overrides));
  return {
    controller,
    update(next: Row[], more: Partial<GridFocusControllerOptions<Row>> = {}) {
      controller.configure(options(next, { ...overrides, ...more }));
      controller.syncFocus();
    },
  };
}

const press = (name: string, target?: unknown): GridKeyEvent => ({
  key: name,
  target,
  preventDefault: vi.fn(),
});

afterEach(() => {
  document.body.innerHTML = "";
});

const at = (index: number) => ({ row: index, col: 0 });
const single = (index: number) => ({ anchor: at(index), head: at(index) });

it("activates the row that was focused after another arrives above it", () => {
  const onActivate = vi.fn();
  const { controller, update } = grid([row("a"), row("b")], { onActivate });
  controller.focusCell(at(1));
  controller.selectRange(single(1));
  update([row("new"), row("a"), row("b")]);
  expect(controller.getSnapshot()).toMatchObject({
    active: at(2),
    range: single(2),
  });
  const cell = document.createElement("td");
  cell.setAttribute(GRID_CELL_ATTR, gridCellAttr(at(2)));
  controller.keyDown(press("Enter", cell));
  expect(onActivate).toHaveBeenCalledExactlyOnceWith(at(2));
});

it("follows a selection of several rows, and tells the host", () => {
  const onRangeChange = vi.fn();
  const { controller, update } = grid([row("a"), row("b"), row("c")], {
    onRangeChange,
  });
  controller.selectRange({ anchor: at(1), head: at(2) });
  onRangeChange.mockClear();
  update([row("b"), row("c")]);
  const moved = { anchor: at(0), head: at(1) };
  expect(controller.getSnapshot().range).toEqual(moved);
  expect(onRangeChange).toHaveBeenCalledExactlyOnceWith(moved);
});

it("clears a selection that lost the row it started or ended on", () => {
  const { controller, update } = grid([row("a"), row("b"), row("c")]);
  controller.selectRange({ anchor: at(0), head: at(1) });
  update([row("a"), row("c")]);
  expect(controller.getSnapshot().range).toBeNull();
});

it("keeps its place when the focused row is gone", () => {
  const { controller, update } = grid([row("a"), row("b"), row("c")]);
  controller.focusCell(at(1));
  controller.selectRange(single(1));
  update([row("a"), row("c")]);
  expect(controller.getSnapshot()).toMatchObject({
    active: at(1),
    range: single(1),
  });
  // The row now focused is the one a later change follows.
  update([row("new"), row("a"), row("c")]);
  expect(controller.getSnapshot().active).toEqual(at(2));
});

it("keeps its place when the row's new cell is not on the page", () => {
  const { controller, update } = grid([row("a"), row("b")]);
  const container = document.createElement("div");
  const cell = document.createElement("div");
  cell.setAttribute(GRID_CELL_ATTR, gridCellAttr(at(0)));
  container.append(cell);
  document.body.append(container);
  controller.attach(container);
  controller.focusCell(at(0));
  update([row("b"), row("a")]);
  expect(controller.getSnapshot().active).toEqual(at(0));
});

it("follows its row while neither place is drawn", () => {
  const { controller, update } = grid([row("a"), row("b")]);
  controller.attach(document.createElement("div"));
  controller.trackFocus(at(1));
  update([row("new"), row("a"), row("b")]);
  expect(controller.getSnapshot().active).toEqual(at(2));
});

it("holds a selection while its rows are outside the loaded window", () => {
  const { controller, update } = grid([row("a"), row("b")]);
  controller.selectRange({ anchor: at(0), head: at(1) });
  update([row("e"), row("f")], { firstRowIndex: 4 });
  expect(controller.getSnapshot().range).toEqual({
    anchor: at(0),
    head: at(1),
  });
  update([row("new"), row("a"), row("b")], { firstRowIndex: 0 });
  expect(controller.getSnapshot().range).toEqual({
    anchor: at(1),
    head: at(2),
  });
});

it("clears a selection whose rows a sort scattered", () => {
  const onRangeChange = vi.fn();
  const [a, b, c, d, e] = ["a", "b", "c", "d", "e"].map(row) as [
    Row,
    Row,
    Row,
    Row,
    Row,
  ];
  const { controller, update } = grid([a, b, c, d, e], { onRangeChange });
  controller.selectRange({ anchor: at(0), head: at(1) });
  onRangeChange.mockClear();
  update([b, c, d, e, a]);
  expect(controller.getSnapshot().range).toBeNull();
  expect(onRangeChange).toHaveBeenCalledExactlyOnceWith(null);
});

it("keeps a selection that a new row arrives inside", () => {
  const { controller, update } = grid([row("a"), row("b"), row("c")]);
  controller.selectRange({ anchor: at(1), head: at(0) });
  update([row("a"), row("new"), row("b"), row("c")]);
  expect(controller.getSnapshot().range).toEqual({
    anchor: at(2),
    head: at(0),
  });
});

it("keeps a whole column selected through a sort", () => {
  const [a, b, c, d, e] = ["a", "b", "c", "d", "e"].map(row) as [
    Row,
    Row,
    Row,
    Row,
    Row,
  ];
  const { controller, update } = grid([a, b, c, d, e]);
  controller.toggleColumn(0);
  update([b, a, c, e, d]);
  const { range } = controller.getSnapshot();
  expect(range).toEqual({ anchor: at(0), head: at(4) });
  expect(
    isGridColumnSelected(
      { enabled: true, range, firstRowIndex: 0, loadedRows: 5 },
      0
    )
  ).toBe(true);
});

it("keeps every chosen row when a sort moves them among themselves", () => {
  const [a, b, c, d] = ["a", "b", "c", "d"].map(row) as [Row, Row, Row, Row];
  const { controller, update } = grid([a, b, c, d]);
  controller.selectRange({ anchor: at(0), head: at(2) });
  update([d, b, c, a]);
  expect(controller.getSnapshot().range).toEqual({
    anchor: at(3),
    head: at(1),
  });
});

it("goes on with a drag while only the values change, and ends it when the rows do", () => {
  const { controller, update } = grid([row("a"), row("b"), row("c")]);
  controller.pressCell(at(0), {});
  update([row("a"), row("b"), row("c")]);
  controller.enterCell(at(1));
  const dragged = { anchor: at(0), head: at(1) };
  expect(controller.getSnapshot().range).toEqual(dragged);
  update([row("a"), row("c"), row("b")]);
  const before = controller.getSnapshot().range;
  controller.enterCell(at(2));
  expect(controller.getSnapshot().range).toBe(before);
});

it("leaves the selection for a cell the focus goes to by itself", () => {
  const { controller } = grid([row("a"), row("b"), row("c")]);
  controller.selectRange({ anchor: at(0), head: at(1) });
  controller.trackFocus(at(1));
  expect(controller.getSnapshot().range).toEqual({
    anchor: at(0),
    head: at(1),
  });
  controller.trackFocus(at(2));
  expect(controller.getSnapshot().range).toEqual(single(2));
});

it("moves to its own row, not to a row of a table inside it", () => {
  const cells = (rows: number[], inner = "") =>
    rows
      .map((n) => `<i tabindex="0" ${GRID_CELL_ATTR}="${n}:0"></i>`)
      .join(inner);
  document.body.innerHTML = `<div data-adapttable-part="root"><section>${cells(
    [0, 1],
    `<div data-adapttable-part="root">${cells([0, 1])}</div>`
  )}</section></div>`;
  const { controller } = grid([row("a"), row("b")]);
  controller.attach(document.querySelector("section"));
  controller.focusCell(at(1));
  controller.syncFocus();
  expect(document.activeElement?.parentElement?.tagName).toBe("SECTION");
});
