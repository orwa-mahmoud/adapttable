import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnMetadata } from "../contracts/columns";
import { createBasicTableEngine } from "../engine/basicTableEngine";
import { createTableEngine } from "../engine/createTableEngine";
import { incrementalViewOf } from "../rows/incrementalView";
import { applyRowPatches, insertRow, updateRow } from "../rows/patch";
import { resetDevWarnings } from "../utils/devWarn";
import {
  createFrontendSource,
  createFrontendSourceWith,
  defaultFrontendRowId,
  defaultSearchText,
  type FrontendEngineFactory,
  type FrontendSourceConfig,
  type FrontendSourceViewState,
  resolvePaginationMode,
} from "./frontendSource";

interface Row {
  id: string;
  name: string;
  count: number;
}

const ROWS: Row[] = [
  { id: "a", name: "Alice", count: 3 },
  { id: "b", name: "Bob", count: 7 },
  { id: "c", name: "Charlie", count: 1 },
];

const COLUMNS: ColumnMetadata<Row>[] = [
  { key: "name", accessor: (row) => row.name },
  { key: "count", sortValue: (row) => row.count },
];

const VIEW: FrontendSourceViewState = {
  page: 1,
  limit: 25,
  search: "",
  sortLevels: [],
  groupBy: [],
  extra: {},
  filterTree: undefined,
};

function config(
  overrides: Partial<FrontendSourceConfig<Row>> = {}
): FrontendSourceConfig<Row> {
  return {
    data: ROWS,
    columns: COLUMNS,
    paginationMode: "paged",
    ...overrides,
  };
}

const ids = (rows: readonly Row[]) => rows.map((row) => row.id);

afterEach(() => {
  vi.restoreAllMocks();
  resetDevWarnings();
});

describe("resolvePaginationMode", () => {
  it("returns a non-auto mode unchanged", () => {
    expect(resolvePaginationMode("paged", true)).toBe("paged");
    expect(resolvePaginationMode("infinite", false)).toBe("infinite");
  });

  it("resolves auto to infinite on mobile and paged on desktop", () => {
    expect(resolvePaginationMode("auto", true)).toBe("infinite");
    expect(resolvePaginationMode("auto", false)).toBe("paged");
  });
});

describe("frontend row defaults", () => {
  it("reads a string or number id, or the row itself", () => {
    expect(defaultFrontendRowId({ id: "x" })).toBe("x");
    expect(defaultFrontendRowId({ id: 4 })).toBe("4");
    expect(defaultFrontendRowId("row")).toBe("row");
    expect(defaultFrontendRowId(9)).toBe("9");
    expect(defaultFrontendRowId({ id: {} })).toBe("");
    expect(defaultFrontendRowId(null)).toBe("");
  });

  it("flattens a row's own values into search text", () => {
    expect(defaultSearchText({ name: "Alice", count: 3 })).toContain("Alice");
  });
});

describe("createFrontendSource", () => {
  it("has no engine before its first update", () => {
    expect(() => createFrontendSource<Row>().engine).toThrow(/update\(\)/);
  });

  it("commits nothing before its first update", () => {
    expect(() => {
      createFrontendSource<Row>().commit();
    }).not.toThrow();
  });

  it("shows every row with no search, sort or filter", () => {
    const frame = createFrontendSource<Row>().update(config(), VIEW);
    expect(ids(frame.rows)).toEqual(["a", "b", "c"]);
    expect(frame.total).toBe(3);
    expect(frame.page).toBe(1);
    expect(frame.hasNextPage).toBe(false);
  });

  it("searches, sorts and pages from the view state", () => {
    const source = createFrontendSource<Row>();
    const searched = source.update(config(), { ...VIEW, search: "bob" });
    expect(ids(searched.rows)).toEqual(["b"]);
    source.commit();

    const sorted = source.update(config(), {
      ...VIEW,
      sortLevels: [{ key: "count", dir: "asc" }],
    });
    expect(ids(sorted.rows)).toEqual(["c", "a", "b"]);
    expect(ids(sorted.allFilteredRows)).toEqual(["c", "a", "b"]);
    source.commit();

    const paged = source.update(config(), { ...VIEW, page: 2, limit: 2 });
    expect(ids(paged.rows)).toEqual(["c"]);
    expect(paged.page).toBe(2);
  });

  it("reads each stage when several land before a commit", () => {
    const source = createFrontendSource<Row>();
    source.update(config(), VIEW);
    source.commit();
    source.update(config(), {
      ...VIEW,
      sortLevels: [{ key: "count", dir: "asc" }],
    });
    const paged = source.update(config(), { ...VIEW, page: 2, limit: 2 });
    expect(ids(paged.rows)).toEqual(["c"]);
    const patched = source.update(config({ data: ROWS.slice(0, 1) }), {
      ...VIEW,
      page: 2,
      limit: 2,
    });
    expect(ids(patched.rows)).toEqual(["a"]);
  });

  it("sorts by a multi-column chain", () => {
    const frame = createFrontendSource<Row>().update(config(), {
      ...VIEW,
      sortLevels: [{ key: "count", dir: "desc" }],
    });
    expect(ids(frame.rows)).toEqual(["b", "a", "c"]);
  });

  it("runs with no columns declared", () => {
    const frame = createFrontendSource<Row>().update(
      config({ columns: undefined }),
      { ...VIEW, search: "ali" }
    );
    expect(ids(frame.rows)).toEqual(["a"]);
  });

  it("clamps a page past the end to the last real one", () => {
    const frame = createFrontendSource<Row>().update(config(), {
      ...VIEW,
      page: 9,
      limit: 2,
    });
    expect(frame.page).toBe(2);
  });

  it("reports more rows beyond an infinite window", () => {
    const source = createFrontendSource<Row>();
    const first = source.update(config({ paginationMode: "infinite" }), {
      ...VIEW,
      limit: 2,
    });
    expect(first.hasNextPage).toBe(true);
    const grown = source.update(config({ paginationMode: "infinite" }), {
      ...VIEW,
      page: 2,
      limit: 2,
    });
    expect(ids(grown.rows)).toEqual(["a", "b", "c"]);
    expect(grown.hasNextPage).toBe(false);
  });

  it("never reports a next page when paged", () => {
    const frame = createFrontendSource<Row>().update(config(), {
      ...VIEW,
      limit: 1,
    });
    expect(frame.hasNextPage).toBe(false);
  });

  it("counts facets after search but before extra filters", () => {
    const frame = createFrontendSource<Row>().update(
      config({ filterFn: (row, extra) => row.name === extra.name }),
      { ...VIEW, search: "o", extra: { name: "Bob" } }
    );
    expect(ids(frame.rows)).toEqual(["b"]);
    expect(ids(frame.allSearchedRows)).toEqual(["b"]);
    const unsearched = createFrontendSource<Row>().update(
      config({ filterFn: (row, extra) => row.name === extra.name }),
      { ...VIEW, extra: { name: "Bob" } }
    );
    expect(unsearched.allSearchedRows).toBe(ROWS);
  });

  it("filters each row once when the rows and the query change together", () => {
    const filterFn = vi.fn(() => true);
    const source = createFrontendSource<Row>();
    source.update(config({ filterFn, filterKey: "a" }), VIEW);
    source.commit();
    filterFn.mockClear();
    const next = ROWS.map((row) => ({ ...row }));
    const frame = source.update(
      config({ data: next, filterFn, filterKey: "a" }),
      {
        ...VIEW,
        sortLevels: [{ key: "count", dir: "asc" }],
      }
    );
    expect(ids(frame.rows)).toEqual(["c", "a", "b"]);
    expect(filterFn).toHaveBeenCalledTimes(next.length);
    source.commit();
    filterFn.mockClear();
    // New filter semantics read the same rows again, once.
    source.update(config({ data: next, filterFn, filterKey: "b" }), {
      ...VIEW,
      sortLevels: [{ key: "count", dir: "desc" }],
    });
    expect(filterFn).toHaveBeenCalledTimes(next.length);
  });

  it("evaluates the first view once", () => {
    const filterFn = vi.fn((row: Row) => row.count > 1);
    const filterTreeFn = vi.fn(() => true);
    const getSortValue = vi.fn((row: Row) => row.count);
    const filterTree = { combinator: "and" as const, conditions: [] };
    const frame = createFrontendSource<Row>().update(
      config({ filterFn, filterTreeFn, getSortValue }),
      {
        ...VIEW,
        filterTree,
        extra: { count: 1 },
        sortLevels: [{ key: "count", dir: "desc" }],
      }
    );
    expect(ids(frame.rows)).toEqual(["b", "a"]);
    expect(filterFn).toHaveBeenCalledTimes(ROWS.length);
    expect(filterTreeFn).toHaveBeenCalledTimes(2);
    expect(getSortValue).toHaveBeenCalledTimes(2);
  });

  it("turns a page without reading the rows again when the row key is a new function", () => {
    const sortValue = vi.fn((row: Row) => row.count);
    const columns: ColumnMetadata<Row>[] = [{ key: "count", sortValue }];
    const source = createFrontendSource<Row>();
    const show = (page: number, getRowId: (row: Row) => string) => {
      const frame = source.update(config({ columns, getRowId }), {
        ...VIEW,
        page,
        limit: 1,
        sortLevels: [{ key: "count", dir: "asc" }],
      });
      source.commit();
      return ids(frame.rows);
    };
    expect(show(1, (row) => row.id)).toEqual(["c"]);
    sortValue.mockClear();
    expect(show(2, (row) => row.id)).toEqual(["a"]);
    expect(sortValue).not.toHaveBeenCalled();
    // Another identity for the same rows still builds them again.
    expect(show(3, (row) => row.name)).toEqual(["b"]);
    expect(source.engine.rowByKey("Bob")).toBe(ROWS[1]);
    expect(source.engine.rowByKey("b")).toBeUndefined();
  });

  it("searches inside the last answer when the term grows with a filter on", () => {
    const includes = vi.spyOn(String.prototype, "includes");
    const searchesFor = (term: string) =>
      includes.mock.calls.filter(([searched]) => searched === term);
    const source = createFrontendSource<Row>();
    const type = (search: string) => {
      includes.mockClear();
      const frame = source.update(config({ filterFn: () => true }), {
        ...VIEW,
        search,
      });
      source.commit();
      return ids(frame.allSearchedRows);
    };
    expect(type("a")).toEqual(["a", "c"]);
    // The engine reads all three rows; the checklists' rows are read from two.
    expect(type("al")).toEqual(["a"]);
    expect(searchesFor("al")).toHaveLength(ROWS.length + 2);
    // Another term, and a shorter one, start from every row again.
    expect(type("b")).toEqual(["b"]);
    expect(type("a")).toEqual(["a", "c"]);
  });

  it("gives the searched rows in source order when nothing else filters", () => {
    const frame = createFrontendSource<Row>().update(config(), {
      ...VIEW,
      search: "li",
      sortLevels: [{ key: "count", dir: "asc" }],
    });
    expect(ids(frame.rows)).toEqual(["c", "a"]);
    // Search alone filtered, so these are the searched rows, in source order.
    expect(ids(frame.allSearchedRows)).toEqual(["a", "c"]);
    const sortedOnly = createFrontendSource<Row>().update(config(), {
      ...VIEW,
      sortLevels: [{ key: "count", dir: "asc" }],
    });
    expect(ids(sortedOnly.allSearchedRows)).toEqual(ids(ROWS));
  });

  it("keeps the facet rows while data and search stay the same", () => {
    const source = createFrontendSource<Row>();
    const first = source.update(config(), { ...VIEW, search: "a" });
    const second = source.update(config(), { ...VIEW, search: "a" });
    expect(second.allSearchedRows).toBe(first.allSearchedRows);
  });

  it("applies the filter tree through filterTreeFn", () => {
    const frame = createFrontendSource<Row>().update(
      config({ filterTreeFn: (row) => row.count > 2 }),
      {
        ...VIEW,
        filterTree: { combinator: "and", conditions: [] },
      }
    );
    expect(ids(frame.rows)).toEqual(["a", "b"]);
  });

  it("keeps the page slice when only callback identities change", () => {
    const source = createFrontendSource<Row>();
    const first = source.update(
      config({ getSearchText: (row) => row.name, columns: [...COLUMNS] }),
      VIEW
    );
    const second = source.update(
      config({ getSearchText: (row) => row.name, columns: [...COLUMNS] }),
      VIEW
    );
    expect(second.rows).toBe(first.rows);
  });

  it("re-sorts when a column's value input changes under the same key", () => {
    const source = createFrontendSource<Row>();
    const byCount = {
      ...VIEW,
      sortLevels: [{ key: "count", dir: "asc" as const }],
    };
    const first = source.update(
      config({ columns: [{ key: "count", sortValue: (row) => row.count }] }),
      byCount
    );
    expect(ids(first.rows)).toEqual(["c", "a", "b"]);
    source.commit();
    const reversed = source.update(
      config({ columns: [{ key: "count", sortValue: (row) => -row.count }] }),
      byCount
    );
    expect(ids(reversed.rows)).toEqual(["b", "a", "c"]);
  });

  it("re-reads a localized column when its data path changes", () => {
    interface Localized {
      id: string;
      label: string;
      labelAr: string;
      labelAlt: string;
    }
    const data: Localized[] = [
      { id: "1", label: "a", labelAr: "ab", labelAlt: "ba" },
      { id: "2", label: "b", labelAr: "a", labelAlt: "z" },
    ];
    const source = createFrontendSource<Localized>();
    const view = {
      ...VIEW,
      sortLevels: [{ key: "label", dir: "asc" as const }],
    };
    const first = source.update(
      {
        data,
        locale: "ar",
        paginationMode: "paged",
        columns: [{ key: "label", i18n: { ar: "labelAr" } }],
      },
      view
    );
    expect(first.rows.map((row) => row.id)).toEqual(["2", "1"]);
    source.commit();
    const moved = source.update(
      {
        data,
        locale: "ar",
        paginationMode: "paged",
        columns: [{ key: "label", i18n: { ar: "labelAlt" } }],
      },
      view
    );
    expect(moved.rows.map((row) => row.id)).toEqual(["1", "2"]);
  });

  it("re-evaluates an explicit filter key on the same data and commits only the changed view", () => {
    const source = createFrontendSource<Row>();
    const first = source.update(
      config({ filterFn: (row) => row.count >= 3, filterKey: "high" }),
      VIEW
    );
    expect(ids(first.rows)).toEqual(["a", "b"]);
    source.commit();
    const before = source.engine.snapshot().revisions;
    const notified = vi.fn();
    source.engine.subscribe("all", notified);

    const next = source.update(
      config({ filterFn: (row) => row.count <= 3, filterKey: "low" }),
      VIEW
    );
    expect(ids(next.rows)).toEqual(["a", "c"]);
    expect(ids(source.engine.rows("page"))).toEqual(["a", "b"]);
    expect(source.engine.candidate.snapshot().revisions.data).toBe(before.data);
    expect(source.engine.candidate.snapshot().revisions.view).toBe(
      before.view + 1
    );
    expect(notified).not.toHaveBeenCalled();

    source.commit();
    expect(ids(source.engine.rows("page"))).toEqual(["a", "c"]);
    expect(source.engine.snapshot().revisions.data).toBe(before.data);
    expect(notified).toHaveBeenCalledTimes(1);

    const same = source.update(
      config({ filterFn: (row) => row.count <= 3, filterKey: "low" }),
      VIEW
    );
    expect(same.rows).toBe(next.rows);
    source.commit();
    expect(notified).toHaveBeenCalledTimes(1);
  });

  it("re-evaluates a changed filter tree predicate without changing its tree or data", () => {
    const source = createFrontendSource<Row>();
    const view: FrontendSourceViewState = {
      ...VIEW,
      filterTree: { combinator: "and", conditions: [] },
    };
    const first = source.update(
      config({ filterTreeFn: (row) => row.id === "a", filterKey: "first" }),
      view
    );
    expect(ids(first.rows)).toEqual(["a"]);
    source.commit();
    const next = source.update(
      config({ filterTreeFn: (row) => row.id === "b", filterKey: "second" }),
      view
    );
    expect(ids(next.rows)).toEqual(["b"]);
    expect(ids(source.engine.rows("page"))).toEqual(["a"]);
    source.commit();
    expect(ids(source.engine.rows("page"))).toEqual(["b"]);
  });

  it("distinguishes numeric and string filter keys and re-evaluates when a key is cleared", () => {
    const source = createFrontendSource<Row>();
    const first = source.update(
      config({ filterFn: (row) => row.id === "a", filterKey: 1 }),
      VIEW
    );
    expect(ids(first.rows)).toEqual(["a"]);
    source.commit();
    const second = source.update(
      config({ filterFn: (row) => row.id === "b", filterKey: "1" }),
      VIEW
    );
    expect(ids(second.rows)).toEqual(["b"]);
    source.commit();
    const cleared = source.update(
      config({ filterFn: (row) => row.id === "c" }),
      VIEW
    );
    expect(ids(cleared.rows)).toEqual(["c"]);
  });

  it("reads the newest callbacks without restaging", () => {
    const source = createFrontendSource<Row>();
    source.update(config({ getSearchText: () => "" }), VIEW);
    const frame = source.update(config({ getSearchText: (row) => row.name }), {
      ...VIEW,
      search: "char",
    });
    expect(ids(frame.rows)).toEqual(["c"]);
  });

  it("caches search text per row until the data changes", () => {
    const getSearchText = vi.fn((row: Row) => row.name);
    const source = createFrontendSource<Row>();
    source.update(config({ getSearchText }), { ...VIEW, search: "a" });
    const calls = getSearchText.mock.calls.length;
    source.update(config({ getSearchText }), { ...VIEW, search: "b" });
    expect(getSearchText.mock.calls).toHaveLength(calls);

    source.update(config({ getSearchText, data: [...ROWS] }), {
      ...VIEW,
      search: "b",
    });
    expect(getSearchText.mock.calls.length).toBeGreaterThan(calls);
  });

  it("forgets only the patched rows' search text on a row patch", () => {
    const getSearchText = vi.fn((row: Row) => row.name);
    const source = createFrontendSource<Row>();
    source.update(config({ getSearchText }), { ...VIEW, search: "a" });
    getSearchText.mockClear();

    const patched = applyRowPatches<Row>(
      ROWS,
      [updateRow("b", { name: "Bea" })],
      (row) => row.id
    );
    const frame = source.update(config({ getSearchText, data: patched }), {
      ...VIEW,
      search: "bea",
    });
    expect(ids(frame.rows)).toEqual(["b"]);
    expect(getSearchText.mock.calls.map(([row]) => row.id)).toEqual(["b"]);
  });

  it("keeps cached search text when a row patch only inserts", () => {
    const getSearchText = vi.fn((row: Row) => row.name);
    const source = createFrontendSource<Row>();
    source.update(config({ getSearchText }), { ...VIEW, search: "a" });
    getSearchText.mockClear();

    const patched = applyRowPatches<Row>(
      ROWS,
      [insertRow({ id: "d", name: "Dana", count: 2 })],
      (row) => row.id
    );
    const frame = source.update(config({ getSearchText, data: patched }), {
      ...VIEW,
      search: "a",
    });
    expect(ids(frame.rows)).toEqual(["a", "c", "d"]);
    expect(getSearchText.mock.calls.map(([row]) => row.id)).toEqual(["d"]);
  });

  it("refreshes every changed search value after two patches coalesce into one update", () => {
    const getSearchText = vi.fn((row: Row) => row.name);
    const source = createFrontendSource<Row>();
    source.update(config({ getSearchText }), { ...VIEW, search: "a" });
    source.commit();
    getSearchText.mockClear();

    const first = applyRowPatches<Row>(
      ROWS,
      [updateRow("a", { name: "Fresh Zoe" })],
      (row) => row.id
    );
    const second = applyRowPatches<Row>(
      first,
      [updateRow("b", { name: "Fresh Bea" })],
      (row) => row.id
    );
    const nextConfig = config({ getSearchText, data: second });
    const frame = source.update(nextConfig, { ...VIEW, search: "fresh" });
    expect(ids(frame.rows)).toEqual(["a", "b"]);
    expect(frame.rows).toEqual([second[0], second[1]]);
    expect(frame.allSearchedRows).toEqual([second[0], second[1]]);
    expect(getSearchText.mock.calls.map(([row]) => row.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    source.commit();

    const zoe = source.update(nextConfig, { ...VIEW, search: "fresh zoe" });
    expect(zoe.rows).toEqual([second[0]]);
    const bea = source.update(nextConfig, { ...VIEW, search: "fresh bea" });
    expect(bea.rows).toEqual([second[1]]);
    const old = source.update(nextConfig, { ...VIEW, search: "alice" });
    expect(old.rows).toEqual([]);
    expect(ROWS[0]?.name).toBe("Alice");
    expect(ROWS[1]?.name).toBe("Bob");
  });

  it("keeps immediate patch optimization after a no-op on the patched array", () => {
    const filterFn = vi.fn((row: Row) => row.count > 0);
    const source = createFrontendSource<Row>();
    source.update(config({ filterFn }), VIEW);
    source.commit();
    filterFn.mockClear();
    const changed = applyRowPatches<Row>(
      ROWS,
      [updateRow("a", { count: 9 })],
      (row) => row.id
    );
    const noOp = applyRowPatches<Row>(
      changed,
      [updateRow("a", { count: 9 })],
      (row) => row.id
    );
    const frame = source.update(config({ filterFn, data: noOp }), VIEW);
    expect(frame.rows).toEqual(changed);
    expect(frame.rows[1]).toBe(ROWS[1]);
    expect(filterFn.mock.calls.map(([row]) => row.id)).toEqual(["a"]);
  });

  it("publishes the staged view only on commit", () => {
    const source = createFrontendSource<Row>();
    source.update(config(), VIEW);
    source.commit();
    const listener = vi.fn();
    source.engine.subscribe("all", listener);

    source.update(config(), { ...VIEW, search: "bob" });
    expect(source.engine.snapshot().total).toBe(3);
    expect(listener).not.toHaveBeenCalled();

    source.commit();
    expect(source.engine.snapshot().total).toBe(1);
    expect(listener).toHaveBeenCalled();
  });

  it("warns when the sort column is not declared", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    createFrontendSource<Row>().update(config({ columns: [] }), {
      ...VIEW,
      sortLevels: [{ key: "missing", dir: "asc" }],
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('sort key "missing" matches no column')
    );
  });

  it("warns when the sort column has no sortable value", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    createFrontendSource<Row>().update(
      config({ columns: [{ key: "name", accessor: () => ({}) }] }),
      { ...VIEW, sortLevels: [{ key: "name", dir: "asc" }] }
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('column "name" has no sortable value')
    );
  });

  it.each([
    ["names only its key", ROWS],
    ["has no value in the first row", [{ ...ROWS[0]!, name: null }, ROWS[1]!]],
  ])("does not warn for a sorted column that %s", (_case, data) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    createFrontendSource<Row>().update(
      config({ data: data as Row[], columns: [{ key: "name" }] }),
      { ...VIEW, sortLevels: [{ key: "name", dir: "desc" }] }
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("warns when a key column holds something that cannot sort", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    createFrontendSource<Row>().update(
      config({
        data: [{ ...ROWS[0]!, name: { first: "Ada" } }] as unknown as Row[],
        columns: [{ key: "name" }],
      }),
      { ...VIEW, sortLevels: [{ key: "name", dir: "desc" }] }
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('column "name" has no sortable value')
    );
  });

  it.each([
    ["warns for a number", (budget: number) => `${String(budget)} USD`, 1],
    [
      "is quiet for a name",
      (budget: number) => (budget > 5 ? "High" : "Low"),
      0,
    ],
  ])("%s that sorts by its formatted text", (_case, shown, calls) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    createFrontendSource<{ id: string; budget: number }>().update(
      {
        data: [{ id: "1", budget: 1200 }],
        columns: [{ key: "budget", formatValue: (row) => shown(row.budget) }],
        paginationMode: "paged",
      },
      { ...VIEW, sortLevels: [{ key: "budget", dir: "asc" }] }
    );
    expect(warn).toHaveBeenCalledTimes(calls);
  });

  it("does not warn when getSortValue resolves the sort", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    createFrontendSource<Row>().update(
      config({ columns: [], getSortValue: (row) => row.name }),
      { ...VIEW, sortLevels: [{ key: "missing", dir: "asc" }] }
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("does not warn when the sort column resolves a primitive", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    createFrontendSource<Row>().update(config(), {
      ...VIEW,
      sortLevels: [{ key: "name", dir: "asc" }],
    });
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("createFrontendSourceWith", () => {
  function groupsOf(rows: readonly Row[]) {
    return incrementalViewOf<{ groups?: readonly unknown[] }>(rows)?.groups;
  }

  it("keeps grouping out of the basic evaluator", () => {
    const source = createFrontendSourceWith<Row>(createBasicTableEngine);
    source.update(config(), { ...VIEW, groupBy: ["name"] });
    source.commit();
    expect(groupsOf(source.engine.rows("full"))).toBeUndefined();
  });

  it("uses the full evaluator when that factory is supplied", () => {
    const source = createFrontendSourceWith<Row>(createTableEngine);
    source.update(config(), { ...VIEW, groupBy: ["name"] });
    source.commit();
    expect(groupsOf(source.engine.rows("full"))).toBeDefined();
  });

  it("switches the evaluator inside the same table", () => {
    const source = createFrontendSourceWith<Row>(createBasicTableEngine);
    source.update(config(), VIEW);
    source.commit();
    const first = source.engine;
    const { tableId } = first;
    first.dispatch({ type: "setSelection", ids: ["1"] });
    const heard = vi.fn();
    first.subscribe("all", heard);

    source.update(config(), { ...VIEW, search: "bob" });
    source.replaceEngine(createTableEngine);
    expect(heard).not.toHaveBeenCalled();
    expect(source.engine).toBe(first);

    source.update(config(), { ...VIEW, groupBy: ["name"] });
    expect(groupsOf(first.rows("full"))).toBeUndefined();
    source.commit();

    expect(source.engine).toBe(first);
    expect(first.tableId).toBe(tableId);
    expect(first.snapshot().selectedIds).toEqual(["1"]);
    expect(groupsOf(first.rows("full"))).toBeDefined();
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("replaces an engine of the host's own that cannot switch", () => {
    // A proxy is an engine this package did not build.
    const hostEngine: FrontendEngineFactory<Row> = (options) =>
      new Proxy(createBasicTableEngine(options), {});
    const source = createFrontendSourceWith<Row>(hostEngine);
    source.update(config(), VIEW);
    source.commit();
    const first = source.engine;
    const dispose = vi.spyOn(first, "dispose");
    expect(source.engineFactory).toBe(hostEngine);

    source.replaceEngine(createTableEngine);
    expect(source.engineFactory).toBe(createTableEngine);
    const view = { ...VIEW, search: "b", groupBy: ["name"] };
    const renamed = ROWS.map((row) =>
      row.id === "a" ? { ...row, name: "Abby" } : row
    );
    const frame = source.update(config({ data: renamed }), view);
    source.commit();

    expect(dispose).toHaveBeenCalledTimes(1);
    expect(source.engine).not.toBe(first);
    expect(ids(frame.rows)).toEqual(["a", "b"]);
    expect(ids(frame.allSearchedRows)).toEqual(["a", "b"]);
    expect(groupsOf(source.engine.rows("full"))).toBeDefined();
    // The new engine is kept from then on.
    const kept = source.engine;
    source.update(config({ data: renamed }), VIEW);
    expect(source.engine).toBe(kept);
  });

  it("stages the evaluator again when its candidate was dropped", () => {
    const source = createFrontendSourceWith<Row>(createBasicTableEngine);
    source.update(config(), { ...VIEW, groupBy: ["name"] });
    source.commit();
    source.replaceEngine(createTableEngine);
    source.update(config(), { ...VIEW, groupBy: ["name"] });
    // A direct write owns the table and drops the render's candidate.
    source.engine.dispatch({ type: "setPage", page: 2 });
    expect(groupsOf(source.engine.rows("full"))).toBeUndefined();

    source.update(config(), { ...VIEW, groupBy: ["name"] });
    source.commit();
    expect(groupsOf(source.engine.rows("full"))).toBeDefined();
  });
});

describe.each([
  ["basic", createBasicTableEngine],
  ["full", createTableEngine],
] as const)("a source over the %s engine", (_name, factory) => {
  it("stages the dataset again after an update that threw", () => {
    let failing = false;
    const filterFn = (_row: Row, extra: FrontendSourceViewState["extra"]) => {
      if (failing && extra.strict === "on") throw new Error("filter failed");
      return true;
    };
    const next: Row[] = [...ROWS, { id: "d", name: "Dana", count: 2 }];
    const strict = { ...VIEW, extra: { strict: "on" } };
    const source = createFrontendSourceWith<Row>(factory);
    source.update(config({ filterFn }), VIEW);
    source.commit();

    failing = true;
    expect(() =>
      source.update(config({ data: next, filterFn }), strict)
    ).toThrow("filter failed");
    failing = false;
    const frame = source.update(config({ data: next, filterFn }), strict);
    source.commit();

    expect(ids(frame.rows)).toEqual(["a", "b", "c", "d"]);
    expect(ids(frame.allSearchedRows)).toEqual(["a", "b", "c", "d"]);
    expect(ids(source.engine.rows("full"))).toEqual(["a", "b", "c", "d"]);
  });

  it("reads search text again for rows a dropped candidate patched", () => {
    const source = createFrontendSourceWith<Row>(factory);
    source.update(config(), VIEW);
    source.commit();
    const renamed = applyRowPatches<Row>(
      ROWS,
      [updateRow("a", { name: "Zed" })],
      (row) => row.id
    );

    source.update(config({ data: renamed }), VIEW);
    // A direct write owns the table: it drops the render's candidate and
    // searches the committed rows, where "a" is still Alice.
    source.engine.dispatch({ type: "setSearch", search: "alice" });
    const frame = source.update(config({ data: renamed }), {
      ...VIEW,
      search: "zed",
    });

    expect(ids(frame.rows)).toEqual(["a"]);
  });

  it("stages the view again after its candidate was discarded", () => {
    const source = createFrontendSourceWith<Row>(factory);
    source.update(config(), VIEW);
    source.commit();
    const searched = { ...VIEW, search: "bob" };

    source.update(config(), searched);
    source.engine.discardCandidate();
    const frame = source.update(config(), searched);
    source.commit();

    expect(ids(frame.rows)).toEqual(["b"]);
    expect(ids(source.engine.rows("full"))).toEqual(["b"]);
  });
});

describe("createFrontendSource — the searchable text changes", () => {
  interface Person {
    id: string;
    first: string;
    last: string;
  }
  const PEOPLE: Person[] = [
    { id: "1", first: "Ada", last: "Lovelace" },
    { id: "2", first: "Alan", last: "Turing" },
    { id: "3", first: "Grace", last: "Hopper" },
  ];
  const byFirst = (row: Person): string => row.first;
  const byLast = (row: Person): string => row.last;
  const peopleConfig = (
    getSearchText: (row: Person) => string
  ): FrontendSourceConfig<Person> => ({
    data: PEOPLE,
    columns: [{ key: "first" }, { key: "last" }],
    paginationMode: "paged",
    getSearchText,
  });
  const engines = [
    ["full", createTableEngine],
    ["basic", createBasicTableEngine],
  ] as const;

  for (const [name, engine] of engines) {
    for (const [label, before, after] of [
      ["an unchanged query", "turing", "turing"],
      ["a query changed in the same update", "ada", "hopper"],
    ] as const) {
      it(`${name} engine: switching the field re-reads every row for ${label}`, () => {
        const source = createFrontendSourceWith<Person>(engine);
        source.update(peopleConfig(byFirst), { ...VIEW, search: before });
        source.commit();
        const frame = source.update(peopleConfig(byLast), {
          ...VIEW,
          search: after,
        });
        source.commit();
        const fresh = createFrontendSourceWith<Person>(engine).update(
          peopleConfig(byLast),
          { ...VIEW, search: after }
        );
        expect(frame.rows.map((row) => row.id)).toEqual(
          fresh.rows.map((row) => row.id)
        );
        expect(frame.total).toBe(fresh.total);
        expect(frame.allSearchedRows.map((row) => row.id)).toEqual(
          fresh.allSearchedRows.map((row) => row.id)
        );
        expect(frame.total).toBe(1);
      });
    }

    it(`${name} engine: an update dropped before commit leaves the next one correct`, () => {
      const source = createFrontendSourceWith<Person>(engine);
      source.update(peopleConfig(byFirst), { ...VIEW, search: "turing" });
      source.commit();
      // A candidate built with the new field and never committed.
      source.update(peopleConfig(byLast), { ...VIEW, search: "turing" });
      source.engine.discardCandidate();
      const retried = source.update(peopleConfig(byLast), {
        ...VIEW,
        search: "turing",
      });
      source.commit();
      expect(retried.rows.map((row) => row.id)).toEqual(["2"]);
      expect(retried.allSearchedRows.map((row) => row.id)).toEqual(["2"]);
    });
  }
});

describe("column reads per update", () => {
  function countedColumns() {
    const read = vi.fn(() => undefined);
    const column: ColumnMetadata<Row> = { key: "name" };
    Object.defineProperty(column, "exportValue", {
      enumerable: true,
      get: read,
    });
    return { columns: [column], read };
  }

  it("reads what the columns read once, whatever the update changes", () => {
    const { columns, read } = countedColumns();
    const source = createFrontendSource<Row>();
    source.update(config({ columns }), VIEW);
    source.commit();
    const views: FrontendSourceViewState[] = [
      VIEW,
      { ...VIEW, limit: 2 },
      { ...VIEW, limit: 2, page: 2 },
    ];
    for (const view of views) {
      read.mockClear();
      source.update(config({ columns }), view);
      source.commit();
      expect(read).toHaveBeenCalledTimes(1);
    }
  });

  it("evaluates again when a rebuilt column reads another field", () => {
    const source = createFrontendSource<Row>();
    const sorted: FrontendSourceViewState = {
      ...VIEW,
      sortLevels: [{ key: "value", dir: "asc" }],
    };
    const byName: ColumnMetadata<Row>[] = [
      { key: "value", sortValue: (row) => row.name },
    ];
    const byCount: ColumnMetadata<Row>[] = [
      { key: "value", sortValue: (row) => row.count },
    ];
    const first = source.update(config({ columns: byName }), sorted);
    source.commit();
    expect(ids(first.rows)).toEqual(["a", "b", "c"]);
    const next = source.update(config({ columns: byCount }), sorted);
    expect(ids(next.rows)).toEqual(["c", "a", "b"]);
  });
});
