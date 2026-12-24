/**
 * A window draws some of a tree's or a group's rows. Each still has the number
 * it has among all of them: the grid, the editors and the window's own
 * measuring go by it.
 */
import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";
import { pinnedSummaryRows } from "./pinned-summary-rows";
import { virtualize } from "./virtualize";

interface Row {
  id: string;
  team: string;
  name: string;
}

const PER_GROUP = 10;
const ROWS: Row[] = Array.from({ length: 100 }, (_, i) => ({
  id: String(i),
  team: `Team ${Math.floor(i / PER_GROUP)}`,
  name: `Person ${i}`,
}));
const COLS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name, editable: true },
  { key: "team", header: "Team", accessor: (r) => r.team },
];

const BOX_HEIGHT = 300;
const ROW_HEIGHT = 50;

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.style.maxHeight === "" ? ROW_HEIGHT : BOX_HEIGHT;
    }
  );
});
afterEach(() => vi.restoreAllMocks());

const parts = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-adapttable-part="${name}"]`),
];

/** A windowed table, scrolled well past its first rows. */
function mountScrolled(props: Record<string, unknown>) {
  render(
    <DataTable<Row>
      data={ROWS}
      columns={COLS}
      rowKey={(r) => r.id}
      urlSync={false}
      forceMobile={false}
      paginationMode="infinite"
      defaults={{ limit: ROWS.length }}
      maxHeight={BOX_HEIGHT}
      cellNavigation
      onCellEdit={() => undefined}
      {...props}
      features={[virtualize({ estimateRowSize: ROW_HEIGHT })]}
    />
  );
  const box = parts("scroll-box")[0]!;
  act(() => {
    box.scrollTop = 60 * ROW_HEIGHT;
    fireEvent.scroll(box);
  });
  const rows = parts("row");
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.length).toBeLessThan(ROWS.length / 2);
  expect(Number(rows[0]!.dataset.rowId)).toBeGreaterThan(PER_GROUP);
  return rows;
}

/** Presses Enter on a row's first cell and reads the editor that opens. */
function editFrom(row: HTMLElement) {
  const cell = row.querySelector<HTMLElement>("[data-grid-cell]")!;
  act(() => cell.focus());
  fireEvent.keyDown(cell, { key: "Enter" });
  return document.querySelector('[data-adapttable-part="edit-cell-editor"]');
}

describe("rows of a scrolled window (unstyled)", () => {
  it("are numbered among every open row of a tree", () => {
    const rows = mountScrolled({
      getParentId: (row: Row) =>
        row.id !== "0" && Number(row.id) < PER_GROUP ? "0" : undefined,
      expandedIds: ["0"],
      onExpandedIdsChange: () => undefined,
    });
    for (const row of rows) {
      const id = Number(row.dataset.rowId);
      expect(row).toHaveAttribute("aria-rowindex", String(id + 1));
      expect(row).toHaveAttribute("data-index", String(id));
      expect(row.querySelector("[data-grid-cell]")).toHaveAttribute(
        "data-grid-cell",
        `${id}:0`
      );
    }
    const row = rows[2]!;
    expect(editFrom(row)).toHaveValue(`Person ${row.dataset.rowId}`);
  });

  it("are measured at their place among the groups' headers", () => {
    const rows = mountScrolled({ groupBy: "team" });
    for (const row of rows) {
      const id = Number(row.dataset.rowId);
      const headers = Math.floor(id / PER_GROUP) + 1;
      expect(row).toHaveAttribute("data-index", String(id + headers));
      expect(row.querySelector("[data-grid-cell]")).toHaveAttribute(
        "data-grid-cell",
        `${id}:0`
      );
    }
    const headers = parts("group-row");
    expect(headers.length).toBeGreaterThan(0);
    for (const header of headers) {
      const group = Number(/Team (\d)/.exec(header.textContent)?.[1]);
      expect(header).toHaveAttribute(
        "data-index",
        String(group * (PER_GROUP + 1))
      );
    }
    const row = rows[2]!;
    expect(editFrom(row)).toHaveValue(`Person ${row.dataset.rowId}`);
  });
});

describe("pinned totals in the grid (unstyled)", () => {
  const total = (id: string): Row => ({ id, team: "", name: id });
  const firstCells = () =>
    [...document.querySelectorAll('[data-grid-cell$=":0"]')].map((cell) => [
      cell.getAttribute("data-grid-cell"),
      cell.textContent,
    ]);

  it.each([
    ["flat rows", {}],
    ["groups", { groupBy: "team" }],
  ])("stand above and below %s, each in a place of its own", (_, props) => {
    render(
      <DataTable<Row>
        data={ROWS.slice(0, 3)}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        forceMobile={false}
        cellNavigation
        features={[
          pinnedSummaryRows<Row>({
            top: [total("Above")],
            bottom: [total("Below")],
          }),
        ]}
        {...props}
      />
    );
    expect(firstCells()).toEqual([
      ["0:0", "Above"],
      ["1:0", "Person 0"],
      ["2:0", "Person 1"],
      ["3:0", "Person 2"],
      ["4:0", "Below"],
    ]);
  });
});
