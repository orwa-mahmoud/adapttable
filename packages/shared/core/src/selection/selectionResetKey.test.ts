import { describe, expect, it } from "vitest";

import { FILTER_ENGINE_IMPL } from "../filters/filterEngine";
import { selectionResetKey } from "./selectionBindingState";

const QUERY = {
  search: "ada",
  extra: { team: ["core"] },
  filterTree: undefined,
  groupBy: undefined,
};

describe("selectionResetKey", () => {
  it("changes when the advanced filter tree changes", () => {
    const tree = {
      combinator: "and" as const,
      conditions: [{ key: "team", op: "eq", value: "core" }],
    };
    expect(selectionResetKey({ ...QUERY, filterTree: tree })).not.toBe(
      selectionResetKey(QUERY)
    );
  });

  it("changes with the search, a filter value or the grouping", () => {
    const base = selectionResetKey(QUERY);
    expect(selectionResetKey({ ...QUERY, search: "grace" })).not.toBe(base);
    expect(selectionResetKey({ ...QUERY, extra: { team: ["web"] } })).not.toBe(
      base
    );
    expect(selectionResetKey({ ...QUERY, groupBy: "team" })).not.toBe(base);
  });

  it("is the same for an equal query rebuilt", () => {
    expect(selectionResetKey({ ...QUERY, extra: { team: ["core"] } })).toBe(
      selectionResetKey(QUERY)
    );
  });
});

describe("selectionResetKey with an advanced filter", () => {
  const withValue = (value: unknown) =>
    selectionResetKey({
      ...QUERY,
      filterTree: {
        combinator: "and",
        conditions: [{ key: "n", op: "eq", value }],
      },
    });

  it("is the same for a tree built again, with a date or a list in it", () => {
    const operands = [
      () => ["core", 1, null],
      () => ({ from: new Date(0), to: new Date(1) }),
    ];
    for (const operand of operands)
      expect(withValue(operand())).toBe(withValue(operand()));
    expect(withValue(new Date(0))).not.toBe(withValue(new Date(1)));
  });

  it("still names the query of a table without filters when JSON cannot write an operand", () => {
    const cycle: { self?: unknown } = {};
    cycle.self = cycle;
    for (const operand of [1n, cycle]) {
      expect(withValue(operand)).toBe(withValue(operand));
      expect(withValue(operand)).not.toBe(
        selectionResetKey({
          ...QUERY,
          search: "grace",
          filterTree: {
            combinator: "and",
            conditions: [{ key: "n", op: "eq", value: operand }],
          },
        })
      );
    }
  });

  it("reads operands JSON cannot write once a table has filters, and any other as before", () => {
    const listed = withValue(["core", 1, null]);
    FILTER_ENGINE_IMPL.buildRuntime({
      columns: [],
      declaredFilters: undefined,
      locale: undefined,
      data: [],
      loadedOptions: {},
      filterTypes: undefined,
      featureHost: undefined,
      optionCache: new Map(),
    });
    expect(withValue(["core", 1, null])).toBe(listed);
    expect(withValue(1n)).toBe(withValue(1n));
    expect(withValue(1n)).not.toBe(withValue(2n));
  });
});
