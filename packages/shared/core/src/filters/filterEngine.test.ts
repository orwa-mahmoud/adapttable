/**
 * The filter engine only exists once the filters feature is composed, which is
 * the point: the base table's graph never imports it. What it does when it IS
 * composed is resolve declarations into a runtime — deriving option lists from
 * the rows, and calling an async loader exactly once no matter how often the
 * table re-renders around it.
 */
import { describe, expect, it, vi } from "vitest";

import type { ColumnMetadata } from "../contracts/columns";
import { FILTER_ENGINE_IMPL, FILTER_RULES } from "./filterEngine";

interface Row {
  id: string;
  team: string;
  city: string;
}

const ROWS: Row[] = [
  { id: "1", team: "core", city: "Paris" },
  { id: "2", team: "web", city: "Lyon" },
  { id: "3", team: "core", city: "Paris" },
];

const COLUMNS: ColumnMetadata<Row>[] = [
  { key: "team", header: "Team", filter: "text" },
  { key: "city", header: "City" },
];

function build(
  declaredFilters: Parameters<
    typeof FILTER_ENGINE_IMPL.buildRuntime<Row>
  >[0]["declaredFilters"],
  loadedOptions: Record<
    string,
    readonly { value: string; label: string }[]
  > = {},
  optionCache = new Map<
    string,
    () => Promise<readonly { value: string; label: string }[]>
  >()
) {
  return FILTER_ENGINE_IMPL.buildRuntime<Row>({
    columns: COLUMNS,
    declaredFilters,
    locale: undefined,
    data: ROWS,
    loadedOptions,
    filterTypes: undefined,
    featureHost: undefined,
    optionCache,
  });
}

describe("FILTER_ENGINE_IMPL.buildRuntime", () => {
  it("names a filter whose key no row has, once a column computes its cell", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const shout: ColumnMetadata<Row> = {
      key: "shout",
      header: "Shout",
      accessor: (row) => row.team.toUpperCase(),
      filter: "text",
    };
    const over = (columns: readonly ColumnMetadata<Row>[]) =>
      FILTER_ENGINE_IMPL.buildRuntime<Row>({
        columns,
        declaredFilters: undefined,
        locale: undefined,
        data: ROWS,
        loadedOptions: {},
        filterTypes: undefined,
        featureHost: undefined,
        optionCache: new Map(),
      });
    // Told where the value is, or reading a key the rows have: nothing to say.
    over([
      { ...shout, filter: { type: "text", getValue: (row: Row) => row.team } },
      { ...shout, key: "team" },
    ]);
    expect(warn).not.toHaveBeenCalled();
    over([shout]);
    expect(warn.mock.calls[0]?.[0]).toContain('the filter on "shout"');
    expect(warn.mock.calls[0]?.[0]).toContain("getValue");
    warn.mockRestore();
  });

  it("resolves a column's shorthand into a real definition", () => {
    const runtime = build(undefined);
    expect(runtime.defs.map((def) => def.key)).toEqual(["team"]);
    expect(typeof runtime.filterKey).toBe("string");
  });

  it("derives an auto option list from the rows themselves", () => {
    const runtime = build([{ key: "city", type: "select", options: "auto" }]);
    const city = runtime.defs.find((def) => def.key === "city");
    expect(city?.options).toEqual([
      { value: "Lyon", label: "Lyon" },
      { value: "Paris", label: "Paris" },
    ]);
  });

  it("prefers an already-loaded list over calling the loader again", () => {
    const options = vi.fn(() => Promise.resolve([]));
    const defs = [{ key: "city", type: "select", options }];
    const pending = build(defs);
    const runtime = build(defs, {
      city: [{ value: "Paris", label: "Paris" }],
    });
    expect(runtime.filterKey).not.toBe(pending.filterKey);
    expect(
      build(defs, { city: [{ value: "Paris", label: "Paris" }] }).filterKey
    ).toBe(runtime.filterKey);
    expect(build(defs).filterKey).toBe(pending.filterKey);
    expect(runtime.defs[1]?.options).toEqual([
      { value: "Paris", label: "Paris" },
    ]);
    expect(options).not.toHaveBeenCalled();
  });

  it("calls an async loader once, however often the table rebuilds", async () => {
    const options = vi.fn(() =>
      Promise.resolve([{ value: "Paris", label: "Paris" }])
    );
    const optionCache = new Map<
      string,
      () => Promise<readonly { value: string; label: string }[]>
    >();
    const defs = [{ key: "city", type: "select" as const, options }];
    const first = build(defs, {}, optionCache);
    const second = build(defs, {}, optionCache);
    const freshCache = build(defs);
    expect(second.filterKey).toBe(first.filterKey);
    expect(freshCache.filterKey).toBe(first.filterKey);
    expect(freshCache.defs[1]?.options).not.toBe(first.defs[1]?.options);
    const load = first.defs[1]?.options as () => Promise<unknown>;
    const again = second.defs[1]?.options as () => Promise<unknown>;
    await Promise.all([load(), again(), load()]);
    expect(options).toHaveBeenCalledTimes(1);
  });
});

describe("the engine's evaluation halves", () => {
  it("evaluates a filter tree against one row", () => {
    const runtime = build(undefined);
    expect(
      FILTER_ENGINE_IMPL.evaluateTree(
        {
          combinator: "and",
          conditions: [{ key: "team", op: "eq", value: "core" }],
        },
        ROWS[0]!,
        runtime.defs,
        runtime.registry
      )
    ).toBe(true);
  });

  it("counts the facets a checklist offers", () => {
    const runtime = build([{ key: "team", type: "checklist" }]);
    const facets = FILTER_ENGINE_IMPL.computeFacets(
      runtime.defs,
      ROWS,
      {},
      () => true,
      runtime.registry
    );
    expect(facets.team?.find((item) => item.value === "core")?.count).toBe(2);
  });

  it("filters and counts the same with the rules alone", () => {
    const read = (rules: typeof FILTER_RULES) => {
      const { defs, registry, filterFn, filterKey } = rules.buildRuntime<Row>({
        columns: COLUMNS,
        declaredFilters: [{ key: "city", type: "checklist" }],
        locale: undefined,
        data: ROWS,
        loadedOptions: {},
        filterTypes: undefined,
        featureHost: undefined,
        optionCache: new Map(),
      });
      const tree = {
        combinator: "and" as const,
        conditions: [{ key: "team", op: "eq", value: "core" }],
      };
      return {
        filterKey,
        kept: ROWS.filter((row) => filterFn(row, { city: ["Lyon"] })),
        inTree: ROWS.filter((row) =>
          rules.evaluateTree(tree, row, defs, registry)
        ),
        facets: rules.computeFacets(defs, ROWS, {}, () => true, registry),
      };
    };
    const alone = read(FILTER_RULES);
    expect(alone).toEqual(read(FILTER_ENGINE_IMPL));
    expect(alone.kept).toEqual([ROWS[1]]);
    expect(alone.inTree).toEqual([ROWS[0], ROWS[2]]);
    expect(alone.facets.city).toHaveLength(2);
  });
});
