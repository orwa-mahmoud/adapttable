/**
 * The lean assembly is what a table costs before a single optional feature is
 * composed: identity splicing, 1×1 cells, no resize handle. Every one of these
 * defaults exists so an omitted feature stays out of the bundle, so what has
 * to hold is that they behave — and that a composed feature's own
 * implementation replaces exactly the entry it supplies and nothing else.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnMetadata } from "../contracts/columns";
import { resetDevWarnings } from "../utils/devWarn";
import {
  type AssemblyFns,
  bodyRowEntries,
  COLUMN_GROUPS_NEED_FEATURE,
  columnSelectLabel,
  filterDefForColumn,
  LEAN_ASSEMBLY,
  pinnedRowPart,
  resolveAssembly,
  rowFlashSignature,
  rowReorderDropCellStyle,
  rowReorderDropStyle,
} from "./leanAssembly";

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: "r1", name: "Ada" },
  { id: "r2", name: "Grace" },
];

const COLUMNS: ColumnMetadata<Row>[] = [
  { key: "name", header: "Name" },
  { key: "team", header: "Team" },
];

const getRowId = (row: Row) => row.id;

describe("the lean body cells", () => {
  it("gives every column a 1×1 cell, keyed by row", () => {
    const cells = LEAN_ASSEMBLY.buildBodyCells({
      rows: ROWS,
      columns: COLUMNS,
      getRowId,
    } as never);
    expect([...cells.keys()]).toEqual(["r1", "r2"]);
    expect(cells.get("r1")).toEqual([
      { column: COLUMNS[0], columnIndex: 0, colSpan: 1, rowSpan: 1 },
      { column: COLUMNS[1], columnIndex: 1, colSpan: 1, rowSpan: 1 },
    ]);
  });

  it("renders only the windowed columns when virtualization asks for a slice", () => {
    const cells = LEAN_ASSEMBLY.buildBodyCells({
      rows: ROWS,
      columns: COLUMNS,
      getRowId,
      windowKeys: new Set(["team"]),
    } as never);
    expect(cells.get("r1")?.map((cell) => cell.column.key)).toEqual(["team"]);
  });

  it("inflates no row spans, because spanning is a feature", () => {
    const cells = LEAN_ASSEMBLY.buildBodyCells({
      rows: ROWS,
      columns: COLUMNS,
      getRowId,
    } as never);
    expect(LEAN_ASSEMBLY.inflateBodyCellRowSpans(cells, [], undefined)).toBe(
      cells
    );
  });
});

describe("the lean extra-row splicing", () => {
  it("returns the entries it was given", () => {
    const entries = [{ key: "r1" }, { key: "r2" }];
    expect(
      LEAN_ASSEMBLY.insertExtraRows(entries, undefined, () => undefined)
    ).toBe(entries);
  });

  it("keys rows without inserting anything between them", () => {
    expect(
      LEAN_ASSEMBLY.insertExtrasBeforeRows(ROWS, undefined, getRowId as never)
    ).toEqual([
      { key: "r1", row: ROWS[0] },
      { key: "r2", row: ROWS[1] },
    ]);
  });

  it("covers no table slots and offers no resize handle", () => {
    expect(
      LEAN_ASSEMBLY.extraCoveredTableSlots("r1", {
        visualIds: [],
        cellsByRow: new Map(),
        leadingCells: 0,
      })
    ).toEqual(new Set());
    expect(
      LEAN_ASSEMBLY.columnResizeHandleProps("name", () => undefined, "Resize")
    ).toBeUndefined();
    expect(
      LEAN_ASSEMBLY.extraHostFillStyle(
        "note",
        undefined,
        ROWS,
        getRowId as never,
        undefined
      )
    ).toBeUndefined();
  });
});

describe("column groups without their feature", () => {
  beforeEach(() => {
    resetDevWarnings();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    resetDevWarnings();
  });

  const plan = (...args: Parameters<AssemblyFns<Row>["groupedHeaderPlan"]>) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    return {
      header: resolveAssembly<Row>().groupedHeaderPlan(...args),
      warned: warn.mock.calls.map(([message]) => String(message)),
    };
  };
  const missing = [expect.stringContaining(COLUMN_GROUPS_NEED_FEATURE)];

  it("draw a flat header and say which feature is missing", () => {
    const grouped = COLUMNS.map((column) => ({ ...column, group: "People" }));
    expect(plan(grouped)).toEqual({ header: null, warned: missing });
  });

  it("say so for a column tree too, whose groups are declared apart", () => {
    const groups = new Map([["people", { align: "start" as const }]]);
    expect(plan(COLUMNS, [], false, groups)).toEqual({
      header: null,
      warned: missing,
    });
  });

  it("say nothing when no column is in a group", () => {
    const ungrouped = COLUMNS.map((column) => ({ ...column, group: "" }));
    expect(plan(COLUMNS, [], false, new Map())).toEqual({
      header: null,
      warned: [],
    });
    expect(plan(ungrouped).warned).toEqual([]);
  });
});

describe("resolveAssembly", () => {
  it("replaces only what a composed feature supplies", () => {
    const buildBodyCells = () => new Map();
    const resolved = resolveAssembly<Row>({ buildBodyCells });
    expect(resolved.buildBodyCells).toBe(buildBodyCells);
    expect(resolved.insertExtraRows).toBe(LEAN_ASSEMBLY.insertExtraRows);
  });

  it("is the lean set when nothing is composed", () => {
    expect(resolveAssembly()).toEqual(LEAN_ASSEMBLY);
  });
});

describe("filterDefForColumn", () => {
  it("matches a def by its column, falling back to its key", () => {
    const defs = [
      { key: "search", column: "name", type: "text" as const },
      { key: "team", type: "text" as const },
    ];
    expect(filterDefForColumn(defs, "name")?.key).toBe("search");
    expect(filterDefForColumn(defs, "team")?.key).toBe("team");
    expect(filterDefForColumn(defs, "salary")).toBeUndefined();
  });

  it("skips an external definition, so the header funnel is not drawn", () => {
    const defs = [
      { key: "status", type: "select" as const, external: true },
      { key: "team", type: "select" as const },
    ];
    expect(filterDefForColumn(defs, "status")).toBeUndefined();
    expect(filterDefForColumn(defs, "team")?.key).toBe("team");
  });
});

describe("columnSelectLabel", () => {
  it("names the column, by header when it is text and by key otherwise", () => {
    expect(
      columnSelectLabel("Select column", { key: "name", header: "Name" })
    ).toBe("Select column: Name");
    expect(columnSelectLabel(undefined, { key: "notes" })).toBe(
      "Select column: notes"
    );
    expect(
      columnSelectLabel("Pick", { key: "cell", header: { rendered: true } })
    ).toBe("Pick: cell");
  });
});

describe("rowFlashSignature", () => {
  it("is empty when nothing is flashing at all", () => {
    expect(rowFlashSignature(undefined, "r1", COLUMNS)).toBe("");
  });

  it("names the flashing columns of that row, in column order", () => {
    const flashing = (rowId: string, key: string) =>
      rowId === "r1" && key !== "name";
    expect(rowFlashSignature(flashing, "r1", COLUMNS)).toBe("team");
    expect(rowFlashSignature(flashing, "r2", COLUMNS)).toBe("");
  });
});

describe("pinnedRowPart", () => {
  it("names the part only for a pinned row", () => {
    expect(pinnedRowPart("top")).toBe("pinned-top");
    expect(pinnedRowPart("bottom")).toBe("pinned-bottom");
    expect(pinnedRowPart(undefined)).toBeUndefined();
  });
});

describe("rowReorderDropCellStyle", () => {
  it("draws the row's drop edge on a cell, and both edges for a drop inside", () => {
    expect(rowReorderDropCellStyle(undefined)).toBeUndefined();
    expect(rowReorderDropCellStyle("before")).toEqual({
      boxShadow: "inset 0 2px 0 0 currentColor",
    });
    expect(rowReorderDropCellStyle("after")).toEqual({
      boxShadow: "inset 0 -2px 0 0 currentColor",
    });
    expect(rowReorderDropCellStyle("inside")).toEqual({
      boxShadow: "inset 0 2px 0 0 currentColor, inset 0 -2px 0 0 currentColor",
    });
  });
});

describe("rowReorderDropStyle", () => {
  it("paints nothing when no drag is in progress", () => {
    expect(rowReorderDropStyle(undefined)).toEqual({});
  });

  it("lifts the row being dragged", () => {
    const opacity = rowReorderDropStyle({ "data-dragging": "" }).opacity;
    expect(typeof opacity).toBe("number");
    expect(opacity).toBeCloseTo(0.45, 5);
  });

  it("draws the drop edge the pointer is over", () => {
    expect(rowReorderDropStyle({ "data-drop": "before" }).boxShadow).toBe(
      "inset 0 2px 0 0 currentColor"
    );
    expect(rowReorderDropStyle({ "data-drop": "after" }).boxShadow).toBe(
      "inset 0 -2px 0 0 currentColor"
    );
    expect(rowReorderDropStyle({ "data-drop": "inside" }).boxShadow).toBe(
      "inset 0 0 0 2px currentColor"
    );
  });

  it("leaves a row's own shadow and opacity alone while nothing is dragged", () => {
    const own = { boxShadow: "0 0 4px red", opacity: 0.8 };
    expect({ ...own, ...rowReorderDropStyle({}) }).toEqual(own);
    expect({
      ...own,
      ...rowReorderDropStyle({ "data-drop": "before" }),
    }).toHaveProperty("opacity", own.opacity);
  });
});

describe("bodyRowEntries", () => {
  const flat = [
    { row: ROWS[0]!, index: 0, key: "r1", sourceIndex: 5 },
    { row: ROWS[1]!, index: 1, key: "r2" },
  ];

  it("renders the flat list when no tree is armed", () => {
    expect(bodyRowEntries(flat)).toEqual([
      { row: ROWS[0], index: 0, key: "r1", sourceIndex: 5 },
      { row: ROWS[1], index: 1, key: "r2", sourceIndex: undefined },
    ]);
  });

  it("renders the tree's own entries, renumbered by position", () => {
    const entries = [
      { row: ROWS[1]!, key: "r2", level: 0, hasChildren: false },
      { row: ROWS[0]!, key: "r1", level: 1, hasChildren: false },
    ];
    const out = bodyRowEntries(flat, { entries } as never);
    expect(out.map((entry) => entry.key)).toEqual(["r2", "r1"]);
    expect(out.map((entry) => entry.index)).toEqual([0, 1]);
    expect(out[1]?.treeEntry?.level).toBe(1);
  });
});

describe("LEAN_ASSEMBLY.buildBodyCells", () => {
  interface Row {
    id: string;
  }
  const columns: ColumnMetadata<Row>[] = ["a", "b", "c"].map((key) => ({
    key,
    header: key,
  }));
  const rows: Row[] = [{ id: "1" }, { id: "2" }, { id: "3" }];

  it("shares one read-only cell list across every plain row", () => {
    const cells = resolveAssembly<Row>().buildBodyCells({
      rows,
      columns,
      getRowId: (row) => row.id,
    });
    const lists = rows.map((row) => cells.get(row.id));
    expect(lists[0]).toEqual([
      { column: columns[0], columnIndex: 0, colSpan: 1, rowSpan: 1 },
      { column: columns[1], columnIndex: 1, colSpan: 1, rowSpan: 1 },
      { column: columns[2], columnIndex: 2, colSpan: 1, rowSpan: 1 },
    ]);
    expect(lists[1]).toBe(lists[0]);
    expect(lists[2]).toBe(lists[0]);
    expect(Object.isFrozen(lists[0])).toBe(true);
    expect(Object.isFrozen(lists[0]?.[0])).toBe(true);
  });

  it("keeps each column's index in the full list when a window hides some", () => {
    const cells = resolveAssembly<Row>().buildBodyCells({
      rows,
      columns,
      getRowId: (row) => row.id,
      windowKeys: new Set(["c"]),
    });
    expect(cells.get("2")).toEqual([
      { column: columns[2], columnIndex: 2, colSpan: 1, rowSpan: 1 },
    ]);
  });
});
