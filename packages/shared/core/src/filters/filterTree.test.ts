import { describe, expect, it, vi } from "vitest";

import type { QueryFilterGroup } from "../contracts/query";
import { defaultFilterRegistry } from "./filterBuiltins";
import type { FilterDef } from "./filterDefs";
import { emptyFilterRegistry, type FilterTypeRegistry } from "./filterRegistry";
import {
  conditionToExtra as conditionToExtraOn,
  evaluateFilterTree as evaluateFilterTreeOn,
  isActiveFilterTree,
  isFilterTreeConditionSet,
  parseFilterTree,
  serializeFilterTree,
  settledFilterTree,
} from "./filterTree";
import { parseStrictFilterTree } from "./filterTreeCodec";

/** The tree evaluated against every built-in type, unless a test passes one. */
function evaluateFilterTree<TRow>(
  tree: QueryFilterGroup | undefined,
  row: TRow,
  defs: readonly FilterDef<TRow>[],
  registry: FilterTypeRegistry = defaultFilterRegistry
): boolean {
  return evaluateFilterTreeOn(tree, row, defs, registry);
}

/** A condition projected with every built-in type, unless a test passes one. */
function conditionToExtra<TRow>(
  def: Parameters<typeof conditionToExtraOn<TRow>>[0],
  condition: Parameters<typeof conditionToExtraOn<TRow>>[1],
  registry: Parameters<
    typeof conditionToExtraOn<TRow>
  >[2] = defaultFilterRegistry
) {
  return conditionToExtraOn(def, condition, registry);
}

interface Row {
  name: string;
  team: string;
  budget: number;
}

const DEFS: FilterDef<Row>[] = [
  { key: "name", type: "text" },
  { key: "team", type: "select" },
  { key: "budget", type: "numberRange" },
];

const ADA: Row = { name: "Ada", team: "Core", budget: 100 };
const ALI: Row = { name: "Ali", team: "Platform", budget: 50 };

const TREE: QueryFilterGroup = {
  combinator: "or",
  conditions: [
    { key: "name", op: "eq", value: "Ada" },
    {
      combinator: "and",
      conditions: [
        { key: "team", op: "eq", value: "Platform" },
        { key: "budget", op: "gte", value: 40 },
      ],
    },
  ],
};

describe("serializeFilterTree / parseFilterTree", () => {
  it("round-trips a nested tree under the v1 prefix", () => {
    const raw = serializeFilterTree(TREE);
    expect(raw?.startsWith("1.")).toBe(true);
    expect(parseFilterTree(raw)).toEqual(TREE);
  });

  it("drops empty trees and unknown / broken encodings", () => {
    expect(serializeFilterTree(undefined)).toBeUndefined();
    expect(
      serializeFilterTree({ combinator: "and", conditions: [] })
    ).toBeUndefined();
    expect(parseFilterTree(null)).toBeUndefined();
    expect(parseFilterTree("")).toBeUndefined();
    expect(parseFilterTree("not-versioned")).toBeUndefined();
    expect(
      parseFilterTree('2.{"combinator":"and","conditions":[]}')
    ).toBeUndefined();
    expect(parseFilterTree("1.not-json")).toBeUndefined();
    expect(parseFilterTree("1.null")).toBeUndefined();
    expect(parseFilterTree('1."and"')).toBeUndefined();
    expect(
      parseFilterTree('1.{"combinator":"xor","conditions":[]}')
    ).toBeUndefined();
    expect(parseFilterTree('1.{"combinator":"and"}')).toBeUndefined();
    expect(isActiveFilterTree({ combinator: "or", conditions: [] })).toBe(
      false
    );
  });

  it("refuses a tree a server cannot trust", () => {
    expect(parseStrictFilterTree(serializeFilterTree(TREE))).toEqual(TREE);
    expect(parseStrictFilterTree(null)).toBeUndefined();
    expect(
      parseStrictFilterTree(
        '1.{"combinator":"and","conditions":[{"key":"name","op":"eq","value":"Ada"},{"nope":true}]}'
      )
    ).toBeUndefined();
  });

  it("strips malformed children instead of inventing a different query", () => {
    expect(
      parseFilterTree(
        '1.{"combinator":"and","conditions":[{"key":"name","op":"eq","value":"Ada"},{"nope":true},{"key":"","op":"eq"},{"key":"name","op":""},null]}'
      )
    ).toEqual({
      combinator: "and",
      conditions: [{ key: "name", op: "eq", value: "Ada" }],
    });
  });
});

describe("evaluateFilterTree", () => {
  it("ANDs and ORs nested groups against the existing predicates", () => {
    expect(evaluateFilterTree(TREE, ADA, DEFS)).toBe(true);
    expect(evaluateFilterTree(TREE, ALI, DEFS)).toBe(true);
    expect(
      evaluateFilterTree(TREE, { name: "Bo", team: "Core", budget: 10 }, DEFS)
    ).toBe(false);
    expect(evaluateFilterTree(undefined, ADA, DEFS)).toBe(true);
  });

  it("treats an unknown key as a match so a stale link does not hide rows", () => {
    expect(
      evaluateFilterTree(
        {
          combinator: "and",
          conditions: [{ key: "gone", op: "eq", value: "x" }],
        },
        ADA,
        DEFS
      )
    ).toBe(true);
  });

  it("leaves out an operator the column's type does not have, and says so", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const row: Row = { name: "Ada", team: "core", budget: 5 };
    const keeps = (op: string, value: unknown) =>
      evaluateFilterTree(
        { combinator: "and", conditions: [{ key: "team", op, value }] },
        row,
        DEFS
      );
    // Read as "eq", "is not web" would hide this row and keep web's.
    expect(keeps("neq", "web")).toBe(true);
    expect(keeps("notIn", ["web"])).toBe(true);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('the operator "neq" for "team"')
    );
    expect(keeps("eq", "web")).toBe(false);
    expect(keeps("in", "core")).toBe(true);
    warn.mockRestore();
  });

  it("ORs to false when no child matches", () => {
    expect(
      evaluateFilterTree(
        {
          combinator: "or",
          conditions: [{ key: "name", op: "eq", value: "Bo" }],
        },
        ADA,
        DEFS
      )
    ).toBe(false);
  });

  it("leaves out conditions still waiting for a value, so an OR stays narrow", () => {
    const tree: QueryFilterGroup = {
      combinator: "or",
      conditions: [
        { key: "team", op: "eq", value: "Core" },
        { key: "name", op: "contains" },
        { combinator: "and", conditions: [{ key: "budget", op: "gte" }] },
      ],
    };
    expect(evaluateFilterTree(tree, ADA, DEFS)).toBe(true);
    // Without the rule the empty condition matched Ali and widened the OR.
    expect(evaluateFilterTree(tree, ALI, DEFS)).toBe(false);
    expect(
      evaluateFilterTree(
        { combinator: "and", conditions: [{ key: "name", op: "eq" }] },
        ALI,
        DEFS
      )
    ).toBe(true);
  });
});

describe("isFilterTreeConditionSet", () => {
  it("needs a value unless the operator takes none", () => {
    expect(isFilterTreeConditionSet({ key: "name", op: "contains" })).toBe(
      false
    );
    expect(
      isFilterTreeConditionSet({ key: "name", op: "contains", value: "" })
    ).toBe(false);
    expect(
      isFilterTreeConditionSet({
        key: "budget",
        op: "between",
        value: ["", ""],
      })
    ).toBe(false);
    expect(isFilterTreeConditionSet({ key: "name", op: "empty" })).toBe(true);
    expect(
      isFilterTreeConditionSet({ key: "budget", op: "gte", value: 0 })
    ).toBe(true);
    expect(
      isFilterTreeConditionSet({ key: "flag", op: "eq", value: false })
    ).toBe(true);
    expect(
      isFilterTreeConditionSet({ key: "budget", op: "between", value: ["", 9] })
    ).toBe(true);
    // A custom type's own value object is a value, whatever its shape.
    expect(
      isFilterTreeConditionSet({ key: "sku", op: "custom", value: { min: 1 } })
    ).toBe(true);
  });
});

describe("settledFilterTree", () => {
  it("drops unfinished conditions and emptied groups, keeping a finished tree as is", () => {
    const finished: QueryFilterGroup = {
      combinator: "and",
      conditions: [{ key: "team", op: "eq", value: "Core" }],
    };
    expect(settledFilterTree(finished)).toBe(finished);
    expect(
      settledFilterTree({
        combinator: "or",
        conditions: [
          { key: "team", op: "eq", value: "Core" },
          { key: "name", op: "contains", value: "" },
          { combinator: "and", conditions: [{ key: "budget", op: "gte" }] },
        ],
      })
    ).toEqual({
      combinator: "or",
      conditions: [{ key: "team", op: "eq", value: "Core" }],
    });
    expect(
      settledFilterTree({
        combinator: "and",
        conditions: [{ key: "name", op: "contains" }],
      })
    ).toBeUndefined();
    expect(settledFilterTree(undefined)).toBeUndefined();
  });
});

describe("conditionToExtra", () => {
  it("projects a checklist list onto the bag without stringifying it", () => {
    expect(
      conditionToExtra(
        { key: "team", type: "checklist" },
        { key: "team", op: "in", value: ["Core", "Web"] }
      )
    ).toEqual({ team: ["Core", "Web"] });
  });

  it("projects range ops onto the From/To or Min/Max pair", () => {
    expect(
      conditionToExtra(DEFS[2]!, {
        key: "budget",
        op: "between",
        value: [10, 20],
      })
    ).toEqual({
      budgetMin: "10",
      budgetMax: "20",
      budgetOp: "between",
    });
    expect(
      conditionToExtra(DEFS[2]!, { key: "budget", op: "lte", value: 5 })
    ).toEqual({ budgetMax: "5", budgetOp: "lte" });
    expect(
      conditionToExtra(
        { key: "hiredAt", type: "dateRange" },
        { key: "hiredAt", op: "relative", value: "today" }
      )
    ).toEqual({
      hiredAtFrom: "today",
      hiredAtOp: "relative",
    });
    expect(conditionToExtra(DEFS[2]!, { key: "budget", op: "empty" })).toEqual({
      budgetOp: "empty",
    });
    expect(
      conditionToExtra(DEFS[2]!, { key: "budget", op: "in", value: [1, 2] })
    ).toEqual({ budget: ["1", "2"], budgetOp: "in" });
    expect(
      conditionToExtra(DEFS[2]!, { key: "budget", op: "in", value: 3 })
    ).toEqual({ budget: ["3"], budgetOp: "in" });
    expect(
      conditionToExtra(DEFS[2]!, { key: "budget", op: "in", value: { x: 1 } })
    ).toEqual({ budget: undefined, budgetOp: "in" });
    expect(
      conditionToExtra(DEFS[2]!, { key: "budget", op: "between", value: 10 })
    ).toEqual({
      budgetMin: "10",
      budgetMax: undefined,
      budgetOp: "between",
    });
    expect(
      conditionToExtra(
        { key: "hiredAt", type: "dateRange" },
        { key: "hiredAt", op: "before", value: "2024-01-01" }
      )
    ).toEqual({
      hiredAtTo: "2024-01-01",
      hiredAtOp: "before",
    });
    expect(
      conditionToExtra(DEFS[0]!, { key: "name", op: "eq", value: true })
    ).toEqual({ name: "true", nameOp: "eq" });
    expect(
      conditionToExtra(DEFS[0]!, { key: "name", op: "eq", value: null })
    ).toEqual({ name: undefined, nameOp: "eq" });
  });

  it("projects an unregistered type as a scalar plus op", () => {
    // A host can declare a custom `type` string without registering a spec.
    // FilterTypeSpec requires conditionToExtra, so the only way here is an
    // unknown type — not a registered type that omitted the projector.
    const def: FilterDef<Row> = { key: "score", type: "custom-score" };
    const empty = emptyFilterRegistry();
    expect(
      conditionToExtra(def, { key: "score", op: "eq", value: 10 }, empty)
    ).toEqual({ score: "10", scoreOp: "eq" });
    expect(
      conditionToExtra(def, { key: "score", op: "eq", value: "high" }, empty)
    ).toEqual({ score: "high", scoreOp: "eq" });
    expect(
      conditionToExtra(def, { key: "score", op: "eq", value: true }, empty)
    ).toEqual({ score: "true", scoreOp: "eq" });
    expect(
      conditionToExtra(def, { key: "score", op: "eq", value: null }, empty)
    ).toEqual({ score: undefined, scoreOp: "eq" });
    expect(
      conditionToExtra(def, { key: "score", op: "eq", value: { n: 1 } }, empty)
    ).toEqual({ score: undefined, scoreOp: "eq" });
  });
});
