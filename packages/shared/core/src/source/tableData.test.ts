import { afterEach, describe, expect, it, vi } from "vitest";

import type { ExtraFilters } from "../contracts/columns";
import { createBasicTableEngine } from "../engine/basicTableEngine";
import { LiveFeatureHost } from "../features/liveFeatureHost";
import type { FilterDef, FilterRuntime } from "../filters/filterDefs";
import { FILTER_ENGINE_IMPL, type FilterEngine } from "../filters/filterEngine";
import type { FilterTypeRegistry } from "../filters/filterRegistry";
import { createTableFilters } from "../filters/tableFilters";
import { resetDevWarnings } from "../utils/devWarn";
import type { TableQueryListener } from "./dataTier";
import {
  createFrontendSourceWith,
  type FrontendSourceViewState,
} from "./frontendSource";
import {
  activeTierValue,
  createTableData,
  INACTIVE_TIER_ROWS,
  type TableDataConfig,
  type TableDataPlan,
  tierRows,
} from "./tableData";
import type { TableSource } from "./TableSource";

interface Row {
  id: string;
  team: string;
}

const ROWS: Row[] = [
  { id: "a", team: "x" },
  { id: "b", team: "y" },
];

const COLUMNS: TableDataConfig<Row>["columns"] = [];

const REGISTRY: FilterTypeRegistry = {
  get: (type) =>
    type === "tags" ? ({ type, widget: "checklist" } as never) : undefined,
  has: () => true,
  types: () => [],
};

const DEFS = [
  { key: "team", type: "checklist" },
  { key: "labels", type: "tags" },
  { key: "name", type: "text" },
] as unknown as FilterDef<Row>[];

/** An engine whose runtime keeps rows on team `x`. */
function engineStub(): FilterEngine & {
  loads: (() => Promise<readonly { value: string; label: string }[]>)[];
} {
  const loads: (() => Promise<readonly { value: string; label: string }[]>)[] =
    [];
  return {
    loads,
    createTableFilters,
    buildRuntime: vi.fn((input) => {
      const runtime: FilterRuntime<Row> = {
        defs: [
          ...DEFS,
          {
            key: "owner",
            type: "text",
            options: () => Promise.resolve([{ value: "o", label: "O" }]),
          },
        ],
        numberExtraKeys: [],
        filterLabels: {},
        arrayExtraKeys: Object.keys(input.loadedOptions),
        filterFn: (row: Row) => row.team === "x",
        registry: REGISTRY,
      };
      return runtime as never;
    }),
    evaluateTree: vi.fn(() => true),
    computeFacets: vi.fn((_defs, rows, extra, keep) => ({
      team: rows
        .filter((row: Row) => keep(row, extra))
        .map((row: Row) => ({ value: row.id, label: row.id, count: 1 })),
    })),
  } as never;
}

/** A structural third-party engine that predates optional runtime keys. */
function firstRowEngine(): FilterEngine {
  return {
    createTableFilters,
    buildRuntime({ data }) {
      return {
        defs: [],
        arrayExtraKeys: [],
        numberExtraKeys: [],
        filterLabels: {},
        filterFn: (row) => row === data[0],
        registry: {
          get: () => undefined,
          has: () => false,
          types: () => [],
        },
      };
    },
    evaluateTree: () => true,
    computeFacets: () => ({}),
  };
}

function config(
  overrides: Partial<TableDataConfig<Row>> = {}
): TableDataConfig<Row> {
  return {
    engine: undefined,
    data: ROWS,
    columns: COLUMNS,
    ...overrides,
  };
}

function sourceOf(overrides: Partial<TableSource<Row>> = {}): TableSource<Row> {
  return {
    rows: ROWS,
    total: 2,
    page: 1,
    limit: 10,
    search: "",
    extra: {},
    allSearchedRows: ROWS,
    ...overrides,
  } as TableSource<Row>;
}

/** The plan's predicate, which a table with filters always has. */
function filterOf(plan: TableDataPlan<Row>) {
  const { filterFn } = plan;
  if (filterFn === undefined) throw new Error("expected the plan to filter");
  return filterFn;
}

afterEach(() => {
  vi.restoreAllMocks();
  resetDevWarnings();
});

describe("createTableData", () => {
  it("resolves the tier and runs without a filter engine", () => {
    const table = createTableData<Row>();
    const plan = table.plan(config());
    expect(plan.tier).toBe("frontend");
    expect(plan.runtime.defs).toEqual([]);
    expect(plan.runtime.registry.get("x")).toBeUndefined();
    expect(plan.runtime.registry.has("x")).toBe(false);
    expect(plan.runtime.registry.types()).toEqual([]);
    // Nothing filters, so there is no predicate to call row by row.
    expect(plan.filterFn).toBeUndefined();
    expect(plan.filterTreeFn).toBeUndefined();
    // A change notification does not change the tier.
    expect(table.plan(config({ onViewChange: vi.fn() })).tier).toBe("frontend");
    // A host predicate alone is the predicate, as it is.
    const hostOnly = (row: Row) => row.id === "a";
    expect(table.plan(config({ filterFn: hostOnly })).filterFn).toBe(hostOnly);

    const resolved = sourceOf();
    expect(table.finish({ resolved, frontend: resolved })).toBe(resolved);
    const release = table.loadOptions();
    release();
  });

  it("does nothing before a plan", () => {
    const table = createTableData<Row>();
    const resolved = sourceOf();
    expect(table.finish({ resolved, frontend: resolved })).toBe(resolved);
    table.commit();
    table.loadOptions()();
  });

  it("builds the runtime once per input and ANDs the host's predicate", () => {
    const engine = engineStub();
    const table = createTableData<Row>();
    const hostFilter = (row: Row) => row.id === "a";
    const first = table.plan(config({ engine, filterFn: hostFilter }));
    const again = table.plan(config({ engine, filterFn: hostFilter }));
    expect(again.runtime).toBe(first.runtime);
    expect(again.filterFn).toBe(first.filterFn);
    expect(engine.buildRuntime).toHaveBeenCalledTimes(1);
    expect(filterOf(first)(ROWS[0]!, {})).toBe(true);
    expect(filterOf(first)(ROWS[1]!, {})).toBe(false);

    const tree = { combinator: "and" as const, conditions: [] };
    expect(first.filterTreeFn?.(ROWS[0]!, tree)).toBe(true);
    expect(engine.evaluateTree).toHaveBeenCalledWith(
      tree,
      ROWS[0],
      first.runtime.defs,
      REGISTRY
    );
  });

  it("keeps the filter key through new rows, generated closures, and unrelated features", () => {
    const table = createTableData<Row>();
    const columns: TableDataConfig<Row>["columns"] = [
      { key: "group", filter: "text", i18n: { en: "team" } },
    ];
    const first = table.plan(
      config({ engine: FILTER_ENGINE_IMPL, columns, locale: "en" })
    );
    const featureHost = new LiveFeatureHost();
    featureHost.registerPanel({ key: "details" });
    const refreshed = table.plan(
      config({
        engine: FILTER_ENGINE_IMPL,
        columns: columns.map((column) => ({ ...column })),
        locale: "en",
        data: [...ROWS],
        featureHost,
      })
    );
    expect(refreshed.runtime.filterFn).not.toBe(first.runtime.filterFn);
    expect(refreshed.runtime.defs[0]!.getValue).not.toBe(
      first.runtime.defs[0]!.getValue
    );
    expect(refreshed.filterKey).toBe(first.filterKey);

    const predicate = table.plan(config({ filterFn: () => true }));
    const replacement = table.plan(config({ filterFn: () => true }));
    expect(replacement.filterKey).toBe(predicate.filterKey);
  });

  it("reads no row for filters nobody set", () => {
    const team = vi.fn((row: Row) => row.team);
    const table = createTableData<Row>();
    const plan = table.plan(
      config({
        engine: FILTER_ENGINE_IMPL,
        declaredFilters: [{ key: "team", type: "text", getValue: team }],
      })
    );
    const source = createFrontendSourceWith<Row>(createBasicTableEngine);
    const view = {
      page: 1,
      limit: 10,
      search: "",
      sortBy: undefined,
      sortDir: undefined,
      sortLevels: [],
      groupBy: [],
      extra: {},
      filterTree: undefined,
    };
    const show = (extra: ExtraFilters) =>
      source.update(
        { ...plan, data: ROWS, columns: COLUMNS, paginationMode: "paged" },
        { ...view, extra }
      ).rows;
    expect(show({})).toEqual(ROWS);
    expect(team).not.toHaveBeenCalled();
    expect(show({ team: "x" })).toEqual([ROWS[0]]);
    expect(team).toHaveBeenCalledTimes(ROWS.length);
  });

  it("keeps one filter tree predicate while the filters stand", () => {
    const table = createTableData<Row>();
    const declaredFilters: FilterDef<Row>[] = [{ key: "team", type: "text" }];
    const same = config({ engine: FILTER_ENGINE_IMPL, declaredFilters });
    const first = table.plan(same).filterTreeFn;
    expect(first).toBeDefined();
    expect(table.plan(same).filterTreeFn).toBe(first);
  });

  it("changes the filter key for declared predicates and registry extensions, and restores it when restored", () => {
    const table = createTableData<Row>();
    const original: FilterDef<Row>[] = [
      { key: "team", type: "text", getValue: (row) => row.team },
    ];
    const originalConfig = config({
      engine: FILTER_ENGINE_IMPL,
      declaredFilters: original,
    });
    const first = table.plan(originalConfig);
    expect(ROWS.filter((row) => filterOf(first)(row, { team: "x" }))).toEqual([
      ROWS[0],
    ]);
    const changed = table.plan(
      config({
        engine: FILTER_ENGINE_IMPL,
        declaredFilters: [
          {
            ...original[0]!,
            getValue: (row) => (row.team === "x" ? "y" : "x"),
          },
        ],
      })
    );
    expect(changed.filterKey).not.toBe(first.filterKey);
    expect(ROWS.filter((row) => filterOf(changed)(row, { team: "x" }))).toEqual(
      [ROWS[1]]
    );

    const removed = table.plan(
      config({ engine: FILTER_ENGINE_IMPL, declaredFilters: [] })
    );
    expect(removed.filterKey).not.toBe(first.filterKey);
    expect(ROWS.filter((row) => filterOf(removed)(row, { team: "x" }))).toEqual(
      ROWS
    );
    expect(table.plan(originalConfig).filterKey).toBe(first.filterKey);

    const featureHost = new LiveFeatureHost();
    featureHost.extendFilterType("text", { match: () => true });
    const extended = table.plan({ ...originalConfig, featureHost });
    expect(extended.filterKey).not.toBe(first.filterKey);
    expect(
      ROWS.filter((row) => filterOf(extended)(row, { team: "x" }))
    ).toEqual(ROWS);
  });

  it("tracks structural engines without runtime keys through replacement and removal", () => {
    const engine = firstRowEngine();
    const replacement: FilterEngine = {
      ...engine,
      buildRuntime(input) {
        return {
          ...engine.buildRuntime(input),
          filterFn: (row) => row === input.data[1],
        };
      },
    };
    const table = createTableData<Row>();
    const first = table.plan(config({ engine }));
    expect(first.runtime.filterKey).toBeUndefined();
    expect(ROWS.filter((row) => filterOf(first)(row, {}))).toEqual([ROWS[0]]);

    const replaced = table.plan(config({ engine: replacement }));
    expect(replaced.runtime.filterKey).toBeUndefined();
    expect(replaced.filterKey).not.toBe(first.filterKey);
    expect(ROWS.filter((row) => filterOf(replaced)(row, {}))).toEqual([
      ROWS[1],
    ]);

    const removed = table.plan(config());
    expect(removed.filterKey).not.toBe(first.filterKey);
    expect(removed.filterKey).not.toBe(replaced.filterKey);
    // Without the engine nothing filters: every row stays, with no predicate.
    expect(removed.filterFn).toBeUndefined();

    const restored = table.plan(config({ engine }));
    expect(restored.filterKey).toBe(first.filterKey);
    expect(ROWS.filter((row) => filterOf(restored)(row, {}))).toEqual([
      ROWS[0],
    ]);
  });

  it("uses a custom runtime key for same-engine semantic changes", () => {
    const base = firstRowEngine();
    let revision = 0;
    const engine: FilterEngine = {
      ...base,
      buildRuntime(input) {
        const selected = input.data[revision];
        return {
          ...base.buildRuntime(input),
          filterKey: String(revision),
          filterFn: (row) => row === selected,
        };
      },
    };
    const table = createTableData<Row>();
    const first = table.plan(config({ engine }));
    const refreshed = table.plan(config({ engine, data: [...ROWS] }));
    expect(refreshed.runtime.filterFn).not.toBe(first.runtime.filterFn);
    expect(refreshed.filterKey).toBe(first.filterKey);
    expect(ROWS.filter((row) => filterOf(refreshed)(row, {}))).toEqual([
      ROWS[0],
    ]);

    revision = 1;
    const changed = table.plan(config({ engine, data: [...ROWS] }));
    expect(changed.filterKey).not.toBe(first.filterKey);
    expect(ROWS.filter((row) => filterOf(changed)(row, {}))).toEqual([ROWS[1]]);

    revision = 0;
    const replaced = table.plan(config({ engine: { ...engine } }));
    expect(replaced.runtime.filterKey).toBe(first.runtime.filterKey);
    expect(replaced.filterKey).not.toBe(first.filterKey);
    expect(table.plan(config({ engine })).filterKey).toBe(first.filterKey);
  });

  it("keys host predicate presence without keying its function identity", () => {
    const engine = firstRowEngine();
    const table = createTableData<Row>();
    const first = table.plan(config({ engine }));
    const added = table.plan(config({ engine, filterFn: () => true }));
    expect(added.filterKey).not.toBe(first.filterKey);
    expect(ROWS.filter((row) => filterOf(added)(row, {}))).toEqual([ROWS[0]]);

    const replaced = table.plan(config({ engine, filterFn: () => false }));
    expect(replaced.filterKey).toBe(added.filterKey);
    expect(ROWS.filter((row) => filterOf(replaced)(row, {}))).toEqual([]);
    expect(table.plan(config({ engine })).filterKey).toBe(first.filterKey);
  });

  it("keeps a loaded option list, and asks for it once, when every update brings a new engine", async () => {
    const options = vi.fn(() => Promise.resolve([{ value: "o", label: "O" }]));
    const declaredFilters: FilterDef<Row>[] = [
      { key: "owner", type: "select", options },
    ];
    const table = createTableData<Row>();
    const update = () =>
      table.plan(
        config({ engine: { ...FILTER_ENGINE_IMPL }, declaredFilters })
      );
    const told = vi.fn();
    table.subscribe(told);
    update();
    table.loadOptions();
    await vi.waitFor(() => {
      expect(told).toHaveBeenCalledTimes(1);
    });
    expect(update().runtime.defs[0]?.options).toEqual([
      { value: "o", label: "O" },
    ]);
    table.loadOptions();
    expect(options).toHaveBeenCalledTimes(1);
  });

  it("computes facets from the searched rows when nothing answered them", () => {
    const engine = engineStub();
    const table = createTableData<Row>();
    table.plan(config({ engine }));
    const resolved = sourceOf({
      filterTree: { combinator: "and", conditions: [] },
    });
    const finished = table.finish({ resolved, frontend: resolved });
    expect(finished.facets).toEqual({
      team: [{ value: "a", label: "a", count: 1 }],
    });
    expect(engine.evaluateTree).toHaveBeenCalled();
    // The same source reads the same result.
    expect(table.finish({ resolved, frontend: resolved })).toBe(finished);

    const untreed = sourceOf();
    expect(
      table.finish({ resolved: untreed, frontend: untreed }).facets
    ).toEqual({ team: [{ value: "a", label: "a", count: 1 }] });

    const answered = sourceOf({ facets: { team: [] } });
    expect(
      table.finish({ resolved: answered, frontend: answered }).facets
    ).toBe(answered.facets);
    const rowless = sourceOf({ allSearchedRows: undefined });
    expect(table.finish({ resolved: rowless, frontend: rowless })).toBe(
      rowless
    );
  });

  it("keeps the facet counts through a page turn, a sort and a loading flag", () => {
    const engine = engineStub();
    const table = createTableData<Row>();
    table.plan(config({ engine }));
    const extra = {};
    const first = sourceOf({ extra });
    const { facets } = table.finish({ resolved: first, frontend: first });
    const moved = sourceOf({
      extra,
      page: 2,
      sortBy: "team",
      sortDir: "asc",
      isFetching: true,
    });
    const next = table.finish({ resolved: moved, frontend: moved });
    expect(next.facets).toBe(facets);
    expect(next.page).toBe(2);
    expect(engine.computeFacets).toHaveBeenCalledTimes(1);
  });

  it("counts again when the searched rows, the filters or the tree change", () => {
    const engine = engineStub();
    const table = createTableData<Row>();
    table.plan(config({ engine }));
    const extra = {};
    const changes: Partial<TableSource<Row>>[] = [
      { extra },
      { extra, allSearchedRows: [ROWS[0]!] },
      { extra: { team: ["x"] } },
      { extra, filterTree: { combinator: "and", conditions: [] } },
    ];
    changes.forEach((change, index) => {
      const resolved = sourceOf(change);
      table.finish({ resolved, frontend: resolved });
      expect(engine.computeFacets).toHaveBeenCalledTimes(index + 1);
    });
  });

  it("loads each filter's own options once and re-plans with them", async () => {
    const engine = engineStub();
    const table = createTableData<Row>();
    const listener = vi.fn();
    const unsubscribe = table.subscribe(listener);
    table.plan(config({ engine }));
    const release = table.loadOptions();
    await Promise.resolve();
    await Promise.resolve();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(table.revision()).toBe(1);
    const replanned = table.plan(config({ engine }));
    expect(replanned.runtime.arrayExtraKeys).toEqual(["owner"]);
    release();
    unsubscribe();
  });

  describe("frontend change notices", () => {
    it("tells a frontend table about each change, not the mount", () => {
      const listener = vi.fn<TableQueryListener>();
      const table = createTableData<Row>();
      const view = sourceOf();
      const frontendMode = config({ onViewChange: listener });

      table.plan(frontendMode);
      table.finish({ resolved: view, frontend: view });
      table.commit();
      expect(listener).not.toHaveBeenCalled();

      const paged = sourceOf({ page: 2 });
      table.plan(frontendMode);
      table.finish({ resolved: paged, frontend: paged });
      table.commit();
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener.mock.calls[0]?.[0]).toMatchObject({
        page: 2,
        sortLevels: [],
      });

      const third = sourceOf({ page: 3 });
      table.plan(frontendMode);
      table.finish({ resolved: third, frontend: third });
      table.commit();
      expect(listener.mock.calls[0]?.[1].signal.aborted).toBe(true);

      table.dispose();
      expect(listener.mock.calls[1]?.[1].signal.aborted).toBe(true);
      table.dispose();
    });

    it("keeps a retained facade and does not abort a notice when the table switches to a source", () => {
      const listener = vi.fn<TableQueryListener>();
      const table = createTableData<Row>();
      const frontend = sourceOf({ page: 1 });
      const changed = sourceOf({ page: 2 });
      const server = sourceOf({ page: 4 });
      const frontendMode = config({ onViewChange: listener });

      table.plan(frontendMode);
      table.finish({ resolved: frontend, frontend });
      table.commit();
      table.plan(frontendMode);
      table.finish({ resolved: changed, frontend: changed });
      table.commit();
      expect(listener).toHaveBeenCalledTimes(1);
      const signal = listener.mock.calls[0]?.[1].signal;
      expect(signal?.aborted).toBe(false);

      table.plan(config({ source: server, onViewChange: listener }));
      expect(table.finish({ resolved: server, frontend: changed })).toBe(
        server
      );
      table.commit();
      expect(listener).toHaveBeenCalledTimes(1);
      expect(signal?.aborted).toBe(false);
      expect(changed.page).toBe(2);

      table.dispose();
      expect(signal?.aborted).toBe(true);
    });

    it("stays quiet for a table that reads a source", () => {
      const listener = vi.fn<TableQueryListener>();
      const table = createTableData<Row>();
      const host = sourceOf();
      table.plan(config({ source: host, onViewChange: listener }));
      table.finish({ resolved: host, frontend: sourceOf() });
      table.commit();
      const moved = sourceOf({ page: 2 });
      table.plan(config({ source: moved, onViewChange: listener }));
      table.finish({ resolved: moved, frontend: moved });
      table.commit();
      expect(listener).not.toHaveBeenCalled();
    });
  });

  it("does not dispose a host-owned source", () => {
    const table = createTableData<Row>();
    const host = sourceOf();
    const dispose = vi.fn();
    Object.assign(host, { dispose });
    expect(table.plan(config({ source: host, data: undefined })).tier).toBe(
      "source"
    );
    expect(table.finish({ resolved: host, frontend: sourceOf() })).toBe(host);
    table.dispose();
    expect(dispose).not.toHaveBeenCalled();
  });
});

describe("tier activation", () => {
  const view: FrontendSourceViewState = {
    page: 1,
    limit: 10,
    search: "n",
    sortBy: undefined,
    sortDir: undefined,
    sortLevels: [],
    groupBy: [],
    extra: {},
    filterTree: undefined,
  };

  it("gives every inactive tier one empty array", () => {
    const rows = [{ id: "1", team: "x" }];
    expect(tierRows(false, rows)).toBe(INACTIVE_TIER_ROWS);
    expect(tierRows(true, undefined)).toBe(INACTIVE_TIER_ROWS);
    expect(tierRows(true, rows)).toBe(rows);
    expect(activeTierValue(false, rows, undefined)).toBeUndefined();
    expect(tierRows(false, rows)).toBe(tierRows(false, undefined));
  });

  it("does not search when the inactive rows repeat", () => {
    let factories = 0;
    const source = createFrontendSourceWith<{ id: string }>((options) => {
      factories += 1;
      return createBasicTableEngine(options);
    });
    const loaded = Array.from({ length: 40 }, (_, index) => ({
      id: String(index),
    }));
    let calls = 0;
    const getSearchText = (row: { id: string }): string => {
      calls += 1;
      return row.id;
    };
    source.update(
      { data: loaded, getSearchText, paginationMode: "paged" },
      view
    );
    const afterLoad = calls;
    expect(afterLoad).toBe(loaded.length);

    source.update(
      { data: INACTIVE_TIER_ROWS, getSearchText, paginationMode: "paged" },
      view
    );
    expect(calls).toBe(afterLoad);
    source.update(
      { data: tierRows(false, loaded), getSearchText, paginationMode: "paged" },
      view
    );
    expect(calls).toBe(afterLoad);
    expect(factories).toBe(1);
    expect(
      source.update(
        { data: INACTIVE_TIER_ROWS, getSearchText, paginationMode: "paged" },
        view
      ).allSearchedRows
    ).toHaveLength(0);
  });
});
