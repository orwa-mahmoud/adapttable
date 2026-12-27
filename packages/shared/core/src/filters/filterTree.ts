/**
 * AND/OR filter tree — the engine behind advanced filters (#278).
 * The URL and Saved Views store a versioned encoding; the frontend
 * predicate and the server query both read the same `QueryFilterGroup`.
 * The builder UI is #279; this file is the evaluator.
 */
import type { ExtraFilters } from "../contracts/columns";
import type { QueryCondition, QueryFilterGroup } from "../contracts/query";
import { everyTest, type RowTest, rowTest } from "../rows/rowTest";
import { isFilterGroup } from "../source/queryContract";
import { devWarn } from "../utils/devWarn";
import { type FilterDef, filterPredicate } from "./filterDefs";
import type { FilterTypeRegistry, FilterTypeSpec } from "./filterRegistry";
import { settledFilterTree } from "./filterTreeCodec";
import { filterOpKey } from "./operators";

export {
  FILTER_TREE_PARAM,
  FILTER_TREE_VERSION,
  isActiveFilterTree,
  isFilterTreeConditionSet,
  parseFilterTree,
  serializeFilterTree,
  settledFilterTree,
} from "./filterTreeCodec";

function asScalar(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return undefined;
}

/**
 * Project one tree condition onto the extra-filter bag the existing
 * per-def predicate already understands.
 *
 * @public
 */
export function conditionToExtra<TRow>(
  def: FilterDef<TRow>,
  condition: QueryCondition,
  registry: FilterTypeRegistry
): ExtraFilters {
  const spec = registry.get(def.type);
  if (spec) return spec.conditionToExtra(def, condition);
  return {
    [def.key]: asScalar(condition.value),
    [filterOpKey(def.key)]: condition.op,
  };
}

/**
 * Evaluate a tree against one row. An empty / missing tree matches
 * every row. A condition with an unknown key, or an operator its type does not
 * have, matches (stale links do not hide data).
 * Conditions still waiting for a value — and groups holding only those — are
 * left out, as if they were not there.
 *
 * @public
 */
export function evaluateFilterTree<TRow>(
  tree: QueryFilterGroup | undefined,
  row: TRow,
  defs: readonly FilterDef<TRow>[],
  registry: FilterTypeRegistry
): boolean {
  return prepareFilterTree(tree, defs, registry)?.(row) ?? true;
}

/** Operators every type reads as its own equality. */
const EQUALITY = /* @__PURE__ */ new Set(["eq", "in"]);

/**
 * Whether a type evaluates an operator as it is named. One it does not know,
 * such as `neq` on a choice, would be read as another operator, and `neq` read
 * as `eq` keeps exactly the wrong rows.
 */
function knowsOperator(
  spec: FilterTypeSpec | undefined,
  { op }: QueryCondition
): boolean {
  return (
    !spec || spec.ops.length === 0 || spec.ops.includes(op) || EQUALITY.has(op)
  );
}

/**
 * One condition with its definition, rule and filter values resolved;
 * `undefined` when it keeps every row, as one that names no known column or
 * no operator of its column's type does.
 */
function prepareCondition<TRow>(
  condition: QueryCondition,
  defs: readonly FilterDef<TRow>[],
  registry: FilterTypeRegistry
): RowTest<TRow> {
  const def = defs.find((item) => item.key === condition.key);
  if (!def) return undefined;
  const spec = registry.get(def.type);
  if (!knowsOperator(spec, condition)) {
    devWarn(
      `The filter tree names the operator "${condition.op}" for "${def.key}", and a "${def.type}" filter has ${(spec?.ops ?? []).join(", ")}. The condition was left out.`
    );
    return undefined;
  }
  return rowTest(
    filterPredicate(def, registry),
    conditionToExtra(def, condition, registry)
  );
}

/**
 * A tree prepared once for one pass over the rows: settled, and each
 * condition's definition, rule and filter values resolved, so a row only runs
 * the rules; `undefined` for a tree that filters nothing.
 */
export function prepareFilterTree<TRow>(
  tree: QueryFilterGroup | undefined,
  defs: readonly FilterDef<TRow>[],
  registry: FilterTypeRegistry
): RowTest<TRow> {
  const settled = settledFilterTree(tree);
  if (!settled) return undefined;
  const parts = settled.conditions.map((node) =>
    isFilterGroup(node)
      ? prepareFilterTree(node, defs, registry)
      : prepareCondition(node, defs, registry)
  );
  if (settled.combinator === "and") return everyTest(parts);
  const active = parts.filter((part) => part !== undefined);
  // One part that keeps every row keeps them all.
  return active.length < parts.length
    ? undefined
    : (row) => active.some((part) => part(row));
}
