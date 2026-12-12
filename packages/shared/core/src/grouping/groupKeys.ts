/**
 * The grouping keys, as a prop, as URL text, and as the list the model walks.
 *
 * The URL writes the keys as one list param — `?groupBy=team,status` — with
 * each key percent-encoded, so a key may hold a comma. Everything past the
 * URL reads them as a list.
 */
import { joinListParam, splitListParam } from "../utils/listParam";
import { sameItems } from "../utils/sameItems";

/** No grouping keys: one shared empty list, so an ungrouped view stays equal to itself. */
export const NO_GROUP_KEYS: readonly string[] = [];

/**
 * Whether two stored groupings are the same: both unset, or the same keys in
 * the same order. An empty list is a cleared grouping, not an unset one.
 */
export function sameGroupBy(
  a: readonly string[] | undefined,
  b: readonly string[] | undefined
): boolean {
  if (a === undefined || b === undefined) return a === b;
  return sameItems(a, b);
}

/**
 * How the grouping keys are written down: one key, a list, or nothing.
 *
 * @public
 */
export type GroupByInput = string | readonly string[] | null | undefined;

/**
 * The grouping keys as a list, in order.
 *
 * Blank entries are dropped rather than grouped on: `"team,"` is a trailing
 * comma, not a request to group by a column with no name.
 *
 * @param value - The prop, the source value, or the URL parameter.
 * @returns The keys, possibly empty.
 *
 * @public
 */
export function parseGroupBy(value: GroupByInput): string[] {
  if (value === null || value === undefined) return [];
  if (typeof value === "string") return splitListParam(value);
  return value.map((key) => key.trim()).filter((key) => key.length > 0);
}

/**
 * Whether a snapshot config asks for groups or totals.
 *
 * An empty `groupBy` (`""`, `[]`, or a blank key) is no grouping, the same
 * reading `createIncrementalView` uses. A summary row or an aggregate spec
 * is totals even when nothing is grouped.
 */
export function groupsOrTotalsRequested(
  groupBy: GroupByInput,
  summaryRow: unknown,
  aggregateSpec: unknown
): boolean {
  return (
    parseGroupBy(groupBy).length > 0 ||
    summaryRow !== undefined ||
    aggregateSpec !== undefined
  );
}

/**
 * The grouping keys as the URL param writes them.
 *
 * @param value - The keys.
 * @returns The list param, or `undefined` when nothing is grouped.
 *
 * @public
 */
export function formatGroupBy(value: GroupByInput): string | undefined {
  const keys = parseGroupBy(value);
  return keys.length === 0 ? undefined : joinListParam(keys);
}
