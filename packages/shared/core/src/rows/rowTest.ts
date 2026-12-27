/**
 * A row filter read once per pass over the rows.
 *
 * A filter answers for one row and one set of values. Most of its work is the
 * same for every row of a pass: which values are set, how a bound parses,
 * where a path leads. A filter that carries `prepare` does that work once.
 */

/** Whether a row stays; `undefined` when every row does. */
export type RowTest<TRow> = ((row: TRow) => boolean) | undefined;

/** A row filter that may know how to prepare itself for one set of values. */
export interface RowFilter<TRow, TValues> {
  (row: TRow, values: TValues): boolean;
  prepare?: (values: TValues) => RowTest<TRow>;
}

/**
 * `filter` for one set of values. A filter with no `prepare`, which a host's
 * own predicate is, runs for each row as it was written.
 */
export function rowTest<TRow, TValues>(
  filter: RowFilter<TRow, TValues> | undefined,
  values: TValues
): RowTest<TRow> {
  if (!filter) return undefined;
  if (filter.prepare) return filter.prepare(values);
  return (row) => filter(row, values);
}

/** Every one of `tests`, in order; `undefined` when none of them filters. */
export function everyTest<TRow>(
  tests: readonly RowTest<TRow>[]
): RowTest<TRow> {
  const active = tests.filter((test) => test !== undefined);
  return active.length > 1
    ? (row) => active.every((test) => test(row))
    : active[0];
}

/**
 * One filter from several, asked for when it runs: a row stays when each of
 * them keeps it, and one that is `undefined` keeps every row.
 */
export function joinFilters<TRow, TValues>(
  read: () => readonly (RowFilter<TRow, TValues> | undefined)[]
): RowFilter<TRow, TValues> {
  const joined: RowFilter<TRow, TValues> = (row, values) =>
    read().every((filter) => !filter || filter(row, values));
  joined.prepare = (values) =>
    everyTest(read().map((filter) => rowTest(filter, values)));
  return joined;
}

/**
 * `filter` with its own values given, to join filters that read others;
 * `undefined` when it has none to filter by.
 */
export function boundFilter<TRow, TBound, TValues>(
  filter: RowFilter<TRow, TBound> | undefined,
  bound: TBound | undefined
): RowFilter<TRow, TValues> | undefined {
  if (!filter || bound === undefined) return undefined;
  const settled: RowFilter<TRow, TValues> = (row) => filter(row, bound);
  settled.prepare = () => rowTest(filter, bound);
  return settled;
}
