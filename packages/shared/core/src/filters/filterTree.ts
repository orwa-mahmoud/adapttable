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
import { type FilterDef, filterPredicate } from "./filterDefs";
import type { FilterTypeRegistry } from "./filterRegistry";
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
 * every row. Unknown condition keys match (stale links do not hide data).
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

/**
 * One condition with its definition, rule and filter values resolved;
 * `undefined` when it keeps every row.
 */
function prepareCondition<TRow>(
  condition: QueryCondition,
  defs: readonly FilterDef<TRow>[],
  registry: FilterTypeRegistry
): RowTest<TRow> {
  const def = defs.find((item) => item.key === condition.key);
  return (
    def &&
    rowTest(
      filterPredicate(def, registry),
      conditionToExtra(def, condition, registry)
    )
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
