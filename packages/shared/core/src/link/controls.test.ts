import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ExtraFilters } from "../contracts/columns";
import type { SortLevel } from "../contracts/query";
import type { TableRuntimeView } from "../features/tableRuntime";
import { defaultFilterRegistry } from "../filters/filterBuiltins";
import { filterStateKeys, RANGE_SUFFIXES } from "../filters/filterDefs";
import { resetDevWarnings } from "../utils/devWarn";
import {
  filterControlOf,
  paginationControlOf,
  searchControlOf,
  sortControlOf,
  viewsControlOf,
} from "./controls";

interface Row {
  id: string;
  status: string;
  hiredAt: string;
  budget: number;
}

function bag() {
  const extra: ExtraFilters = {};
  const query = {
    extra,
    setExtras(patch: ExtraFilters) {
      Object.assign(extra, patch);
    },
  };
  return { extra, query };
}

function view(partial: {
  filterDefs: TableRuntimeView<Row>["filterDefs"];
  query?: object;
}): TableRuntimeView<Row> {
  return {
    rows: [],
    getRowId: (row: Row) => row.id,
    rowLabel: (row: Row) => row.id,
    filterRegistry: defaultFilterRegistry,
    ...partial,
  } as unknown as TableRuntimeView<Row>;
}

beforeEach(() => {
  resetDevWarnings();
  vi.restoreAllMocks();
});

describe("filterControlOf", () => {
  it("warns and changes nothing before the table has mounted", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const control = filterControlOf<Row>(undefined, "status");
    expect(control.ready).toBe(false);
    control.set("unpaid");
    control.clear();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        "filterControlOf: the linked table has not mounted — compose link.feature in its features"
      )
    );
  });

  it("warns once for an undeclared key and leaves the bag alone", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { extra, query } = bag();
    const control = filterControlOf(
      view({
        filterDefs: [{ key: "team", type: "select", label: "Team" }],
        query,
      }),
      "status"
    );
    expect(control.ready).toBe(false);
    control.set("unpaid");
    control.clear();
    expect(extra).toEqual({});
    filterControlOf(
      view({
        filterDefs: [{ key: "team", type: "select", label: "Team" }],
        query,
      }),
      "status"
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain(
      'filter "status" is not declared'
    );
    expect(warn.mock.calls[0]?.[0]).toContain("team");
  });

  it("reads a static select and writes its key", () => {
    const { extra, query } = bag();
    const options = [
      { value: "unpaid", label: "Unpaid" },
      { value: "paid", label: "Paid" },
    ];
    const control = filterControlOf(
      view({
        filterDefs: [
          { key: "status", type: "select", label: "Status", options },
        ],
        query,
      }),
      "status"
    );
    expect(control.ready).toBe(true);
    expect(control.label).toBe("Status");
    expect(control.options).toBe(options);
    expect(control.loadingOptions).toBe(false);
    expect(control.active).toBe(false);
    control.set("unpaid");
    const next = filterControlOf(
      view({
        filterDefs: [
          { key: "status", type: "select", label: "Status", options },
        ],
        query: { ...query, extra },
      }),
      "status"
    );
    expect(next.value).toBe("unpaid");
    expect(next.active).toBe(true);
    next.clear();
    expect(extra.status).toBeUndefined();
  });

  it("reports a loader as loading and an already loaded list as options", () => {
    const loader = () => Promise.resolve([{ value: "a", label: "A" }]);
    const loading = filterControlOf(
      view({
        filterDefs: [{ key: "status", type: "select", options: loader }],
        query: bag().query,
      }),
      "status"
    );
    expect(loading.options).toEqual([]);
    expect(loading.loadingOptions).toBe(true);
    const loaded = [{ value: "unpaid", label: "Unpaid" }];
    const ready = filterControlOf(
      view({
        filterDefs: [{ key: "status", type: "select", options: loaded }],
        query: bag().query,
      }),
      "status"
    );
    expect(ready.options).toBe(loaded);
    expect(ready.loadingOptions).toBe(false);
  });

  it("uses the range suffix keys, which are not index 0 and 1 for a number range", () => {
    const dateKeys = filterStateKeys(
      { key: "hiredAt", type: "dateRange" },
      defaultFilterRegistry
    );
    const numberKeys = filterStateKeys(
      { key: "budget", type: "numberRange" },
      defaultFilterRegistry
    );
    expect(dateKeys[0]).toBe("hiredAt" + RANGE_SUFFIXES.dateRange.start);
    expect(dateKeys[1]).toBe("hiredAt" + RANGE_SUFFIXES.dateRange.end);
    expect(numberKeys[0]).toBe("budget");
    expect(numberKeys[1]).not.toBe("budget" + RANGE_SUFFIXES.numberRange.end);

    const { extra, query } = bag();
    const control = filterControlOf(
      view({
        filterDefs: [{ key: "budget", type: "numberRange", label: "Budget" }],
        query,
      }),
      "budget"
    );
    control.range?.setStart(10);
    control.range?.setEnd(20);
    expect(extra.budgetMin).toBe(10);
    expect(extra.budgetMax).toBe(20);
    expect(extra.budget).toBeUndefined();
    control.range?.setStart(undefined);
    expect(extra.budgetMin).toBeUndefined();
    expect(extra.budgetMax).toBe(20);
  });
});

function queryBag() {
  const state: { sortLevels: readonly SortLevel[]; search: string } = {
    sortLevels: [],
    search: "",
  };
  const query = {
    page: 1,
    limit: 10,
    get search() {
      return state.search;
    },
    get sortLevels() {
      return state.sortLevels;
    },
    setPage: () => undefined,
    setLimit: () => undefined,
    setSearch(text: string) {
      state.search = text;
    },
    setSortLevels(levels: readonly SortLevel[]) {
      state.sortLevels = levels;
    },
  };
  return { state, query };
}

function liveView(query: object): TableRuntimeView<Row> {
  return {
    rows: [],
    getRowId: (row: Row) => row.id,
    rowLabel: (row: Row) => row.id,
    columns: [
      { key: "status", header: "Status", sortable: true },
      { key: "hiredAt", header: "Hired", sortable: true },
      { key: "budget", header: "Budget" },
    ],
    query,
  } as unknown as TableRuntimeView<Row>;
}

describe("sortControlOf", () => {
  it("offers the sortable columns and sets ascending by default", () => {
    const { state, query } = queryBag();
    const control = sortControlOf(liveView(query));
    expect(control.ready).toBe(true);
    expect(control.options).toEqual([
      { value: "status", label: "Status" },
      { value: "hiredAt", label: "Hired" },
    ]);
    control.set("hiredAt");
    expect(state).toMatchObject({
      sortLevels: [{ key: "hiredAt", dir: "asc" }],
    });
    control.set("status", "desc");
    expect(state).toMatchObject({
      sortLevels: [{ key: "status", dir: "desc" }],
    });
    const next = sortControlOf(liveView(query));
    expect(next.value).toBe("status");
    expect(next.direction).toBe("desc");
    next.toggleDirection();
    expect(state.sortLevels).toEqual([{ key: "status", dir: "asc" }]);
    next.set(undefined);
    expect(state.sortLevels).toEqual([]);
    control.set("status");
    control.clear();
    expect(state.sortLevels).toEqual([]);
  });

  it("shows no choice while several columns are sorted, and clears them", () => {
    const { state, query } = queryBag();
    state.sortLevels = [
      { key: "status", dir: "asc" },
      { key: "hiredAt", dir: "desc" },
    ];
    const control = sortControlOf(liveView(query));
    expect(control.value).toBeUndefined();
    expect(control.direction).toBeUndefined();
    control.clear();
    expect(state.sortLevels).toEqual([]);
  });

  it("warns when toggling with no sort and before the table has mounted", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { state, query } = queryBag();
    sortControlOf(liveView(query)).toggleDirection();
    expect(state.sortLevels).toEqual([]);
    expect(warn.mock.calls[0]?.[0]).toContain(
      "toggleDirection needs an active sort"
    );
    const early = sortControlOf<Row>(undefined);
    expect(early.ready).toBe(false);
    expect(early.options).toEqual([]);
    early.set("status");
    early.toggleDirection();
    early.clear();
    expect(warn.mock.calls[1]?.[0]).toContain(
      "sortControlOf: the linked table has not mounted"
    );
    expect(state.sortLevels).toEqual([]);
  });
});

describe("searchControlOf", () => {
  it("commits trimmed text and clears", () => {
    const { state, query } = queryBag();
    const control = searchControlOf(liveView(query));
    expect(control.ready).toBe(true);
    control.set("  ada ");
    expect(state.search).toBe("ada");
    expect(searchControlOf(liveView(query)).value).toBe("ada");
    control.clear();
    expect(state.search).toBe("");
  });

  it("warns and changes nothing before the table has mounted", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const control = searchControlOf<Row>(undefined);
    expect(control).toMatchObject({ ready: false, value: "" });
    control.set("x");
    control.clear();
    expect(warn.mock.calls[0]?.[0]).toContain(
      "searchControlOf: the linked table has not mounted"
    );
  });
});

describe("paginationControlOf", () => {
  function pagedView(total: number | undefined, page = 2, rows = 10) {
    const writes: { page: number[]; limit: number[] } = { page: [], limit: [] };
    const query = {
      page,
      limit: 10,
      total,
      defaultLimit: 25,
      search: "",
      setPage: (next: number) => writes.page.push(next),
      setLimit: (next: number) => writes.limit.push(next),
      setSearch: () => undefined,
      setSortLevels: () => undefined,
    };
    const view = {
      ...liveView(query),
      rows: Array.from({ length: rows }, (_, i) => ({ id: String(i) })),
    } as unknown as TableRuntimeView<Row>;
    return { view, writes };
  }

  it("reads the page, its range and the sizes to offer", () => {
    const { view } = pagedView(42);
    expect(paginationControlOf(view)).toMatchObject({
      ready: true,
      page: 2,
      totalPages: 5,
      limit: 10,
      total: 42,
      fromIndex: 11,
      toIndex: 20,
    });
    expect(paginationControlOf(view).pageSizeOptions).toContain(25);
  });

  it("offers the pages a source with no count can reach", () => {
    const { view, writes } = pagedView(undefined);
    const uncounted = {
      ...view,
      query: { ...view.query, pageCount: 3 },
    } as TableRuntimeView<Row>;
    const control = paginationControlOf(uncounted);
    expect(control).toMatchObject({ page: 2, totalPages: 3 });
    control.onPageChange(9);
    expect(writes.page).toEqual([3]);
  });

  it("clamps a page past the end and writes through the table", () => {
    const { view, writes } = pagedView(42);
    const control = paginationControlOf(view);
    control.onPageChange(9);
    control.onPageChange(0);
    control.onLimitChange(50);
    expect(writes).toEqual({ page: [5, 1], limit: [50] });
  });

  it("keeps an uncounted total unknown", () => {
    const { view, writes } = pagedView(undefined, 3, 4);
    const control = paginationControlOf(view);
    expect(control.total).toBeUndefined();
    expect(control).toMatchObject({ fromIndex: 21, toIndex: 24 });
    control.onPageChange(7);
    expect(writes.page).toEqual([7]);
  });

  it("warns and changes nothing before the table has mounted", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const control = paginationControlOf<Row>(undefined);
    expect(control.ready).toBe(false);
    control.onPageChange(2);
    expect(() => control.onLimitChange(50)).not.toThrow();
    expect(warn.mock.calls[0]?.[0]).toContain(
      "paginationControlOf: the linked table has not mounted"
    );
  });
});

describe("viewsControlOf", () => {
  function viewsView() {
    const state = {
      mode: "table",
      activeRowId: undefined as string | undefined,
    };
    const view = {
      rows: [],
      getRowId: (row: Row) => row.id,
      rowLabel: (row: Row) => row.id,
      views: {
        modes: [
          { key: "table", label: "Table" },
          { key: "board", label: "Board" },
        ],
        get mode() {
          return state.mode;
        },
        setMode: (key: string) => {
          state.mode = key;
        },
        get activeRowId() {
          return state.activeRowId;
        },
        setActiveRow: (id: string | undefined) => {
          state.activeRowId = id;
        },
      },
    } as unknown as TableRuntimeView<Row>;
    return { state, view };
  }

  it("reads and sets the mode and the active row", () => {
    const { state, view } = viewsView();
    const control = viewsControlOf(view);
    expect(control.ready).toBe(true);
    expect(control.modes.map((mode) => mode.key)).toEqual(["table", "board"]);
    control.setMode("board");
    control.setActiveRow("r2");
    expect(state).toEqual({ mode: "board", activeRowId: "r2" });
    expect(viewsControlOf(view).mode).toBe("board");
  });

  it("warns for an undeclared mode, a table without views and before mount", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { state, view } = viewsView();
    viewsControlOf(view).setMode("gallery");
    expect(state.mode).toBe("table");
    expect(warn.mock.calls[0]?.[0]).toContain('mode "gallery" is not declared');
    const plain = viewsControlOf(liveView(queryBag().query));
    expect(plain.ready).toBe(false);
    plain.setMode("board");
    expect(warn.mock.calls[1]?.[0]).toContain("does not compose views()");
    viewsControlOf<Row>(undefined).setActiveRow("r1");
    expect(warn.mock.calls[2]?.[0]).toContain(
      "viewsControlOf: the linked table has not mounted"
    );
  });
});
