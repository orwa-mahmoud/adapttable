import { describe, expect, it, vi } from "vitest";

import type { ColumnMetadata } from "../contracts/columns";
import { resetDevWarnings } from "../utils/devWarn";
import {
  type FilterDef,
  rangeFilterSpecs,
  textFilterSpecs,
} from "./filterDefs";
import {
  FILTER_ENGINE_IMPL,
  filterEngineForDeclared,
  filterEngineForWidgets,
} from "./filterEngine";
import type { FilterTypeSpec } from "./filterRegistry";

interface Row {
  name: string;
  age: number;
}
const rows: Row[] = [
  { name: "Ada", age: 36 },
  { name: "Grace", age: 85 },
];
const columns: ColumnMetadata<Row>[] = [{ key: "name" }, { key: "age" }];

function runtime(
  engine: typeof FILTER_ENGINE_IMPL,
  defs: FilterDef<Row>[],
  filterTypes?: FilterTypeSpec[]
) {
  return engine.buildRuntime({
    columns,
    declaredFilters: defs,
    locale: undefined,
    data: rows,
    loadedOptions: {},
    filterTypes,
    featureHost: undefined,
    optionCache: new Map(),
  });
}

describe("filterEngineForWidgets", () => {
  it("holds only the types the widgets carry", () => {
    const engine = filterEngineForWidgets([{ specs: textFilterSpecs() }]);
    const built = runtime(engine, [{ key: "name", type: "text" }]);
    expect(built.registry.types()).toEqual(["text"]);
    expect(rows.filter((row) => built.filterFn(row, { name: "gra" }))).toEqual([
      rows[1],
    ]);
  });

  it("joins the types of every widget, and a widget without rules adds none", () => {
    const engine = filterEngineForWidgets([
      { specs: textFilterSpecs() },
      {},
      { specs: rangeFilterSpecs() },
    ]);
    const built = runtime(engine, [{ key: "age", type: "numberRange" }]);
    expect(new Set(built.registry.types())).toEqual(
      new Set(["text", "dateRange", "numberRange"])
    );
  });

  it("still layers the host's own filter types on top", () => {
    const custom: FilterTypeSpec = {
      ...textFilterSpecs()[0]!,
      type: "initial",
      match: (def, extra, row) =>
        String((row as Row)[def.key as keyof Row]).startsWith(
          String(extra[def.key] ?? "")
        ),
    };
    const engine = filterEngineForWidgets([{ specs: textFilterSpecs() }]);
    const built = runtime(engine, [{ key: "name", type: "initial" }], [custom]);
    expect(built.registry.types()).toEqual(["text", "initial"]);
    expect(rows.filter((row) => built.filterFn(row, { name: "A" }))).toEqual([
      rows[0],
    ]);
  });

  it("matches the full engine on the types it holds", () => {
    const defs: FilterDef<Row>[] = [{ key: "name", type: "text" }];
    const lean = runtime(
      filterEngineForWidgets([{ specs: textFilterSpecs() }]),
      defs
    );
    const full = runtime(FILTER_ENGINE_IMPL, defs);
    for (const extra of [{ name: "a" }, { name: "x" }, {}]) {
      expect(rows.map((row) => lean.filterFn(row, extra))).toEqual(
        rows.map((row) => full.filterFn(row, extra))
      );
    }
    expect(Object.keys(lean.filterLabels)).toEqual(
      Object.keys(full.filterLabels)
    );
  });
});

describe("filterEngineForDeclared", () => {
  const textWidget = { kinds: ["text" as const] };

  it("holds only the declared specs and ignores specs carried on the widget", () => {
    const widgetWithSpecs = { ...textWidget, specs: rangeFilterSpecs() };
    const engine = filterEngineForDeclared(
      [widgetWithSpecs],
      textFilterSpecs()
    );
    const built = runtime(engine, [{ key: "name", type: "text" }]);
    expect(built.registry.types()).toEqual(["text"]);
    expect(rows.filter((row) => built.filterFn(row, { name: "gra" }))).toEqual([
      rows[1],
    ]);
  });

  it("throws when a declared spec has no widget and no render", () => {
    expect(() =>
      filterEngineForDeclared([textWidget], rangeFilterSpecs())
    ).toThrow(/"numberRange" draws "numberRange"/);
  });

  it("accepts a spec that draws itself", () => {
    const spec: FilterTypeSpec = {
      ...textFilterSpecs()[0]!,
      type: "sku",
      widget: "select",
      render: () => "sku",
    };
    const engine = filterEngineForDeclared([textWidget], [spec]);
    expect(
      runtime(engine, [{ key: "name", type: "sku" }]).registry.types()
    ).toEqual(["sku"]);
  });

  it("ignores a widget entry with no specs and no kinds", () => {
    const engine = filterEngineForDeclared(
      [{ kinds: [] }, textWidget],
      textFilterSpecs()
    );
    const built = runtime(engine, [{ key: "name", type: "text" }]);
    expect(built.registry.types()).toEqual(["text"]);
    expect(rows.filter((row) => built.filterFn(row, { name: "gra" }))).toEqual([
      rows[1],
    ]);
  });

  it("warns and matches every row when the filter type was not declared", () => {
    resetDevWarnings();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const engine = filterEngineForDeclared([textWidget], []);
    const built = runtime(engine, [{ key: "name", type: "declared-missing" }]);
    expect(built.registry.has("text")).toBe(false);
    expect(built.filterFn(rows[0]!, { name: "nope" })).toBe(true);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Unknown filter type "declared-missing"')
    );
    warn.mockRestore();
  });

  it("still layers the host's own filter types on top", () => {
    const custom: FilterTypeSpec = {
      ...textFilterSpecs()[0]!,
      type: "initial",
    };
    const engine = filterEngineForDeclared([textWidget], textFilterSpecs());
    const built = runtime(engine, [{ key: "name", type: "initial" }], [custom]);
    expect(built.registry.types()).toEqual(["text", "initial"]);
  });
});
