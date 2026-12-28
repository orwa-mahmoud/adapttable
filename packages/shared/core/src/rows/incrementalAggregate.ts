/**
 * Incremental built-in aggregates — the same numbers `aggregate`
 * would compute, updated from the rows a patch touched instead of a full
 * walk of the set.
 *
 * Custom aggregators, a dirty min/max (the old extremum left the set) and a
 * sum of fractions, which subtracting leaves a remainder in, fall back to a
 * rescan of the rows the total describes. That is still
 * the group or the filtered set, not the unfiltered source.
 */
import {
  aggregate,
  type AggregateOptions,
  type AggregateSpec,
  resolveAggregateValue,
  toAggregateNumber,
  toAggregateOrdered,
} from "../aggregate/aggregate";
import type {
  AggregateName,
  AggregateOrderedValue,
  ColumnMetadata,
} from "../contracts/columns";
import type { DisplayValue } from "../display";
import { decimal } from "../utils/decimal";

interface ColumnAcc {
  kind: AggregateName | "custom";
  sum: number;
  /** Every number added so far, and their sum, is a whole one held exactly. */
  exact: boolean;
  numericCount: number;
  presentCount: number;
  min: number | undefined;
  max: number | undefined;
  minResult: AggregateOrderedValue;
  maxResult: AggregateOrderedValue;
  /** The old min or max left, or the sum is not exact; `read` must rescan. */
  dirty: boolean;
}

interface ColumnBinding {
  key: string;
  acc: ColumnAcc;
}

/**
 * Running totals for one {@link AggregateSpec} over a changing row set.
 *
 * @typeParam TRow - The row type.
 */
export interface IncrementalAggregate<TRow> {
  /** The aggregate being computed. */
  spec: AggregateSpec;
  /** Options the aggregate was built with. */
  options: AggregateOptions<TRow>;
  /** Columns by key. */
  columns: ReadonlyMap<string, ColumnMetadata<TRow>>;
  /** Per-column bindings for the aggregate. */
  bindings: ColumnBinding[];
}

/**
 * Start a running total from the rows already in the set.
 *
 * @typeParam TRow - The row type.
 * @param spec - The same declaration `aggregate` takes.
 * @param rows - The rows the total currently describes.
 * @param options - Column resolvers and an optional formatter.
 */
export function createIncrementalAggregate<TRow>(
  spec: AggregateSpec,
  rows: readonly TRow[],
  options: AggregateOptions<TRow> = {}
): IncrementalAggregate<TRow> {
  const columns = new Map(
    options.columns?.map((column) => [column.key, column])
  );
  const bindings: ColumnBinding[] = [];
  for (const [key, fn] of Object.entries(spec)) {
    if (!fn) continue;
    const kind = builtInName(fn);
    bindings.push({
      key,
      acc: {
        kind: kind ?? "custom",
        sum: 0,
        exact: true,
        numericCount: 0,
        presentCount: 0,
        min: undefined,
        max: undefined,
        minResult: undefined,
        maxResult: undefined,
        dirty: kind === undefined,
      },
    });
  }
  const state: IncrementalAggregate<TRow> = {
    spec,
    options,
    columns,
    bindings,
  };
  for (const row of rows) addAggregateRow(state, row);
  return state;
}

/**
 * Fold one row into the running total.
 *
 * @typeParam TRow - The row type.
 * @param state - The running total.
 * @param row - The row that entered the set.
 */
export function addAggregateRow<TRow>(
  state: IncrementalAggregate<TRow>,
  row: TRow
): void {
  for (const { key, acc } of state.bindings) {
    applyValue(acc, valueOf(state, row, key), 1);
  }
}

/**
 * Fold one row out of the running total.
 *
 * @typeParam TRow - The row type.
 * @param state - The running total.
 * @param row - The row that left the set.
 */
export function removeAggregateRow<TRow>(
  state: IncrementalAggregate<TRow>,
  row: TRow
): void {
  for (const { key, acc } of state.bindings) {
    applyValue(acc, valueOf(state, row, key), -1);
  }
}

/**
 * The totals after `left` rows left the set and `entered` rows entered it,
 * as a new accumulator: `state` is never written.
 *
 * @typeParam TRow - The row type.
 * @param state - The accumulator to continue.
 * @param left - Rows that left the set.
 * @param entered - Rows that entered it.
 */
export function movedIncrementalAggregate<TRow>(
  state: IncrementalAggregate<TRow>,
  left: readonly TRow[],
  entered: readonly TRow[]
): IncrementalAggregate<TRow> {
  const next: IncrementalAggregate<TRow> = {
    ...state,
    bindings: state.bindings.map(({ key, acc }) => ({ key, acc: { ...acc } })),
  };
  for (const row of left) removeAggregateRow(next, row);
  for (const row of entered) addAggregateRow(next, row);
  // Rows can enter anywhere, and fractions add up differently in each order.
  for (const { acc } of next.bindings) acc.dirty ||= !acc.exact;
  return next;
}

/**
 * Read the current cells. When a built-in is dirty or a custom aggregator
 * is in play, rescans `rows` so the answer still matches `aggregate`.
 *
 * @typeParam TRow - The row type.
 * @param state - The running total.
 * @param rows - The rows the total describes, for a rescan.
 */
export function readIncrementalAggregate<TRow>(
  state: IncrementalAggregate<TRow>,
  rows: readonly TRow[]
): Partial<Record<string, DisplayValue>> {
  if (state.bindings.some((binding) => binding.acc.kind === "custom")) {
    return aggregate(state.spec, state.options)(rows);
  }
  if (state.bindings.some((binding) => binding.acc.dirty)) {
    rescan(state, rows);
  }
  const out: Partial<Record<string, DisplayValue>> = {};
  const format = state.options.format;
  for (const { key, acc } of state.bindings) {
    const result = cellOf(acc);
    out[key] = format ? format(result, key) : result;
  }
  return out;
}

function builtInName(fn: unknown): AggregateName | undefined {
  if (
    fn === "sum" ||
    fn === "avg" ||
    fn === "count" ||
    fn === "min" ||
    fn === "max"
  ) {
    return fn;
  }
  return undefined;
}

function valueOf<TRow>(
  state: IncrementalAggregate<TRow>,
  row: TRow,
  key: string
): AggregateOrderedValue {
  return resolveAggregateValue(row, key, state.columns.get(key));
}

function applyValue(
  acc: ColumnAcc,
  value: AggregateOrderedValue,
  sign: 1 | -1
): void {
  if (acc.kind === "custom") {
    acc.dirty = true;
    return;
  }
  if (value === undefined || value === null) return;
  acc.presentCount += sign;
  if (acc.kind === "count") return;
  if (acc.kind === "min" || acc.kind === "max") {
    applyOrdered(acc, value, sign);
    return;
  }
  const n = toAggregateNumber(value);
  if (n === undefined) return;
  acc.sum += sign * n;
  acc.numericCount += sign;
  acc.exact &&= Number.isSafeInteger(n) && Number.isSafeInteger(acc.sum);
  if (sign === -1) acc.dirty ||= !acc.exact;
}

function applyOrdered(
  acc: ColumnAcc,
  value: AggregateOrderedValue,
  sign: 1 | -1
): void {
  const ordered = toAggregateOrdered(value);
  if (!ordered) return;
  acc.numericCount += sign;
  if (sign === 1) {
    if (acc.min === undefined || ordered.rank < acc.min) {
      acc.min = ordered.rank;
      acc.minResult = ordered.result;
    }
    if (acc.max === undefined || ordered.rank > acc.max) {
      acc.max = ordered.rank;
      acc.maxResult = ordered.result;
    }
    return;
  }
  if (acc.numericCount <= 0) {
    acc.min = undefined;
    acc.max = undefined;
    acc.minResult = undefined;
    acc.maxResult = undefined;
    acc.dirty = false;
    return;
  }
  if (ordered.rank === acc.min || ordered.rank === acc.max) acc.dirty = true;
}

function rescan<TRow>(
  state: IncrementalAggregate<TRow>,
  rows: readonly TRow[]
): void {
  for (const { acc } of state.bindings) {
    acc.sum = 0;
    acc.exact = true;
    acc.numericCount = 0;
    acc.presentCount = 0;
    acc.min = undefined;
    acc.max = undefined;
    acc.minResult = undefined;
    acc.maxResult = undefined;
    acc.dirty = false;
  }
  for (const row of rows) addAggregateRow(state, row);
}

function cellOf(acc: ColumnAcc): DisplayValue | undefined {
  let result: DisplayValue | undefined;
  if (acc.kind === "sum") result = decimal(acc.sum);
  else if (acc.kind === "count") result = acc.presentCount;
  else if (acc.kind === "avg") {
    result = acc.numericCount ? decimal(acc.sum / acc.numericCount) : undefined;
  } else if (acc.kind === "min") result = acc.minResult;
  else result = acc.maxResult;
  return result;
}
