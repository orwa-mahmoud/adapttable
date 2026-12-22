/**
 * The query stage every row model shares: which rows match the search and
 * filters, how they sort, and which configuration changes force a re-query.
 * The basic and full row models both evaluate it from here.
 */
import { columnValueInputs } from "../columns/columnValueInputs";
import type { SortableValue } from "../contracts/columns";
import type { SortLevel } from "../contracts/query";
import { cellSortReader } from "../engine/cellValue";
import { engineSearchText } from "../engine/searchText";
import { stableKey } from "../utils/stableKey";
import type { IncrementalViewConfig } from "./incremental";
import { everyTest, type RowTest, rowTest } from "./rowTest";

export function definedConfigPatch<TRow>(
  patch: Partial<IncrementalViewConfig<TRow>>
): Partial<IncrementalViewConfig<TRow>> {
  const defined: Partial<IncrementalViewConfig<TRow>> = {};
  for (const key of Object.keys(
    patch
  ) as (keyof IncrementalViewConfig<TRow>)[]) {
    const value = patch[key];
    if (value !== undefined) Object.assign(defined, { [key]: value });
  }
  return defined;
}

type ConfigKey = keyof IncrementalViewConfig<never>;

/**
 * Whether two configurations say the same in the fields one fingerprint reads.
 * Fields that kept their value need no text; a callback counts by presence.
 */
export function sameConfig<TRow>(
  before: IncrementalViewConfig<TRow>,
  after: IncrementalViewConfig<TRow>,
  values: readonly ConfigKey[],
  callbacks: readonly ConfigKey[],
  fingerprint: (config: IncrementalViewConfig<TRow>) => string
): boolean {
  return (
    (values.every((key) => Object.is(before[key], after[key])) &&
      callbacks.every(
        (key) => (before[key] === undefined) === (after[key] === undefined)
      )) ||
    fingerprint(before) === fingerprint(after)
  );
}

const QUERY_VALUES: readonly ConfigKey[] = [
  "search",
  "extra",
  "filterTree",
  "sortBy",
  "sortDir",
  "sortLevels",
  "locale",
];
const QUERY_CALLBACKS: readonly ConfigKey[] = [
  "filterFn",
  "filterTreeFn",
  "getSortValue",
];

/** Whether two configurations keep the same rows in the same order. */
export function sameQuery<TRow>(
  before: IncrementalViewConfig<TRow>,
  after: IncrementalViewConfig<TRow>
): boolean {
  return (
    sameConfig(
      before,
      after,
      QUERY_VALUES,
      QUERY_CALLBACKS,
      queryStateFingerprint
    ) &&
    // One column list read twice gives one answer, so it needs no text.
    (before.columns === after.columns ||
      stableKey(columnValueInputs(before.columns)) ===
        stableKey(columnValueInputs(after.columns)))
  );
}

function queryStateFingerprint<TRow>(
  config: IncrementalViewConfig<TRow>
): string {
  return stableKey({
    search: config.search ?? "",
    extra: config.extra ?? {},
    filterTree: config.filterTree ?? null,
    sortBy: config.sortBy ?? null,
    sortDir: config.sortDir ?? null,
    sortLevels: (config.sortLevels ?? []).map((level) => ({
      key: level.key,
      dir: level.dir,
    })),
    locale: config.locale ?? null,
    hasFilterFn: config.filterFn !== undefined,
    hasFilterTreeFn: config.filterTreeFn !== undefined,
    hasGetSortValue: config.getSortValue !== undefined,
  });
}

/** The levels the query sorts by, outermost first; empty when it does not sort. */
export function sortLevels<TRow>(
  config: IncrementalViewConfig<TRow>
): readonly SortLevel[] {
  if (config.sortLevels && config.sortLevels.length > 0) {
    return config.sortLevels;
  }
  return config.sortBy && config.sortDir
    ? [{ key: config.sortBy, dir: config.sortDir }]
    : [];
}

export function searchTerm<TRow>(config: IncrementalViewConfig<TRow>): string {
  return config.search?.trim().toLowerCase() ?? "";
}

/** Whether a row passes `config`'s extra filters and filter tree. */
export function filterTest<TRow>(
  config: Pick<
    IncrementalViewConfig<TRow>,
    "filterFn" | "extra" | "filterTreeFn" | "filterTree"
  >
): RowTest<TRow> {
  const { filterTree } = config;
  return everyTest([
    rowTest(config.filterFn, config.extra ?? {}),
    filterTree && rowTest(config.filterTreeFn, filterTree),
  ]);
}

/**
 * Whether a row passes `config`'s search, extra filters and filter tree. The
 * term, the filter values and the callbacks are read once, not once per row.
 */
export function rowMatcher<TRow>(
  config: IncrementalViewConfig<TRow>
): RowTest<TRow> {
  const term = searchTerm(config);
  const project = config.getSearchText ?? engineSearchText;
  return everyTest([
    term ? (row) => project(row).toLowerCase().includes(term) : undefined,
    filterTest(config),
  ]);
}

/**
 * How one sort level reads a row, prepared once per sort: the host's
 * `getSortValue`, else the level's column, found once rather than per row.
 */
export function sortValueReader<TRow>(
  key: string,
  config: IncrementalViewConfig<TRow>
): (row: TRow) => SortableValue {
  const { getSortValue } = config;
  if (getSortValue) return (row) => getSortValue(row, key);
  const column = config.columns?.find((item) => item.key === key);
  // A column that declares `sortValue` owns its whole ordering, including the
  // rows it answers `null` for — that answer means "this one has no place in
  // the order", and the comparator groups those at the end. Reading the
  // accessor for those rows instead would order one column by two different
  // extractors at once: some rows by their value, the rest by their rendered
  // text, with nothing on screen to say which row got which.
  if (!column) return () => null;
  return cellSortReader(column, config.locale);
}
