import {
  FILTER_PREFIX,
  PARAM_ACTIVE_ROW,
  PARAM_COL_GROUPS,
  PARAM_COL_HIDDEN,
  PARAM_COL_NAMES,
  PARAM_COL_ORDER,
  PARAM_COL_PINNED,
  PARAM_COL_WIDTHS,
  PARAM_DENSITY,
  PARAM_FILTER_TREE,
  PARAM_FIND,
  PARAM_FORMULA,
  PARAM_GROUP_AGGREGATES,
  PARAM_GROUP_BY,
  PARAM_GROUP_CLOSED,
  PARAM_LIMIT,
  PARAM_PAGE,
  PARAM_PIVOT,
  PARAM_ROW_PIN,
  PARAM_SEARCH,
  PARAM_SORT,
  PARAM_SORT_BY,
  PARAM_SORT_DIR,
  PARAM_VIEW,
} from "./serialize";

/** Current table URL-state schema marker. */
export const PARAM_URL_STATE_VERSION = "atv";

/** Largest canonical query-string slice accepted for one table. */
export const MAX_TABLE_URL_STATE_LENGTH = 8192;

const CURRENT_URL_STATE_VERSION = "1";

/** Fixed parameter names owned by one table namespace. */
const TABLE_PARAM_NAMES: readonly string[] = [
  PARAM_URL_STATE_VERSION,
  PARAM_PAGE,
  PARAM_LIMIT,
  PARAM_SEARCH,
  PARAM_FIND,
  PARAM_SORT_BY,
  PARAM_SORT_DIR,
  PARAM_SORT,
  PARAM_GROUP_BY,
  PARAM_GROUP_AGGREGATES,
  PARAM_COL_HIDDEN,
  PARAM_COL_PINNED,
  PARAM_COL_ORDER,
  PARAM_COL_WIDTHS,
  PARAM_COL_NAMES,
  PARAM_COL_GROUPS,
  PARAM_ROW_PIN,
  PARAM_FILTER_TREE,
  PARAM_GROUP_CLOSED,
  PARAM_DENSITY,
  PARAM_VIEW,
  PARAM_ACTIVE_ROW,
  PARAM_PIVOT,
  PARAM_FORMULA,
];

/** Whether a query parameter is recognized state for this table. */
export function ownsTableUrlParam(key: string, namespace: string): boolean {
  return (
    TABLE_PARAM_NAMES.some((name) => key === namespace + name) ||
    key.startsWith(namespace + FILTER_PREFIX)
  );
}

/**
 * Collect recognized state in source order, normalizing duplicate keys with
 * the first value winning.
 */
function inspectTableParams(
  params: URLSearchParams,
  namespace: string
): { canonical: URLSearchParams; serializedLength: number } {
  const canonical = new URLSearchParams();
  const serialized = new URLSearchParams();
  const seen = new Set<string>();
  params.forEach((value, key) => {
    if (!ownsTableUrlParam(key, namespace)) return;
    serialized.append(key, value);
    if (seen.has(key)) return;
    seen.add(key);
    canonical.append(key, value);
  });
  return { canonical, serializedLength: serialized.toString().length };
}

function isCurrentAndWithinLimit(
  table: ReturnType<typeof inspectTableParams>,
  namespace: string
): boolean {
  const marker = table.canonical.get(namespace + PARAM_URL_STATE_VERSION);
  if (marker !== null && marker !== CURRENT_URL_STATE_VERSION) return false;
  return table.serializedLength <= MAX_TABLE_URL_STATE_LENGTH;
}

/**
 * Parse one table's recognized query state. Unknown app/table parameters are
 * outside the returned slice. An absent marker is version 1; an unknown marker
 * or oversized slice yields an empty namespace.
 */
export function parseTableUrlState(
  search: string,
  namespace: string
): URLSearchParams {
  const table = inspectTableParams(new URLSearchParams(search), namespace);
  return isCurrentAndWithinLimit(table, namespace)
    ? table.canonical
    : new URLSearchParams();
}

function replaceOwnedParams(
  all: URLSearchParams,
  table: URLSearchParams,
  namespace: string
): void {
  const stale: string[] = [];
  all.forEach((_, key) => {
    if (ownsTableUrlParam(key, namespace)) stale.push(key);
  });
  for (const key of stale) all.delete(key);
  table.forEach((value, key) => {
    all.append(key, value);
  });
}

/**
 * What a write to one table's state came to.
 *
 * @internal
 */
export interface TableUrlWrite {
  /** The whole query string to navigate to. */
  readonly search: string;
  /** Whether it holds the proposal; an oversized one keeps the state before. */
  readonly accepted: boolean;
}

/**
 * Update one table's recognized state while preserving every unrelated,
 * unknown, and differently-namespaced parameter.
 *
 * Invalid incoming state starts from an empty namespace. Every successful
 * write stamps the current marker. If the proposal exceeds the per-table cap,
 * the previous valid state is retained and stamped instead.
 */
function writeTableUrlState(
  search: string,
  namespace: string,
  mutate: (table: URLSearchParams) => void,
  rejectProposal: boolean
): TableUrlWrite {
  const all = new URLSearchParams(search);
  const incoming = inspectTableParams(all, namespace);
  const incomingValid = isCurrentAndWithinLimit(incoming, namespace);
  const previous = incomingValid ? incoming.canonical : new URLSearchParams();
  const proposed = new URLSearchParams(previous);

  mutate(proposed);
  proposed.set(namespace + PARAM_URL_STATE_VERSION, CURRENT_URL_STATE_VERSION);
  const proposal = inspectTableParams(proposed, namespace);
  const accepted =
    !rejectProposal && proposal.serializedLength <= MAX_TABLE_URL_STATE_LENGTH;
  const next = accepted ? proposal.canonical : new URLSearchParams(previous);
  next.set(namespace + PARAM_URL_STATE_VERSION, CURRENT_URL_STATE_VERSION);
  // An unmarked incoming slice can sit exactly at the cap, leaving no room
  // for the marker. Missing already means v1, so retain that valid slice
  // unmarked instead of erasing it while rejecting an oversized proposal.
  if (next.toString().length > MAX_TABLE_URL_STATE_LENGTH) {
    next.delete(namespace + PARAM_URL_STATE_VERSION);
  }

  replaceOwnedParams(all, next, namespace);
  return { search: all.toString(), accepted };
}

/**
 * {@link updateTableUrlState}, saying whether the URL took the change.
 *
 * @internal
 */
export function proposeTableUrlState(
  search: string,
  namespace: string,
  mutate: (table: URLSearchParams) => void
): TableUrlWrite {
  return writeTableUrlState(search, namespace, mutate, false);
}

export function updateTableUrlState(
  search: string,
  namespace: string,
  mutate: (table: URLSearchParams) => void
): string {
  return proposeTableUrlState(search, namespace, mutate).search;
}

/** Mark a table's slice as the current version, in place. */
export function stampTableUrlState(
  table: URLSearchParams,
  namespace: string
): URLSearchParams {
  table.set(namespace + PARAM_URL_STATE_VERSION, CURRENT_URL_STATE_VERSION);
  return table;
}

/**
 * A saved slice, whatever its length. An unknown version contributes no
 * recognized state.
 */
export function parseSavedTableState(
  saved: string,
  namespace: string
): URLSearchParams {
  const { canonical } = inspectTableParams(
    new URLSearchParams(saved),
    namespace
  );
  const marker = canonical.get(namespace + PARAM_URL_STATE_VERSION);
  return marker === null || marker === CURRENT_URL_STATE_VERSION
    ? canonical
    : new URLSearchParams();
}

/**
 * A saved slice without its longest parameters, as far as the URL has no room
 * for them. One that fits comes back as it is.
 */
export function fitTableUrlState(saved: string, namespace: string): string {
  const { canonical } = inspectTableParams(
    new URLSearchParams(saved),
    namespace
  );
  // The version marker is written with the slice, so it needs its room too.
  const isTooLong = (): boolean =>
    stampTableUrlState(new URLSearchParams(canonical), namespace).toString()
      .length > MAX_TABLE_URL_STATE_LENGTH;
  if (!isTooLong()) return saved;
  const longestFirst = [...canonical].sort(
    ([, a], [, b]) => b.length - a.length
  );
  for (const [key] of longestFirst) {
    canonical.delete(key);
    if (!isTooLong()) break;
  }
  return canonical.toString();
}

/** Capture a canonical, current-version table slice for Saved Views. */
export function captureTableUrlState(
  search: string,
  namespace: string
): string {
  const table = parseTableUrlState(search, namespace);
  table.set(namespace + PARAM_URL_STATE_VERSION, CURRENT_URL_STATE_VERSION);
  if (table.toString().length > MAX_TABLE_URL_STATE_LENGTH) {
    table.delete(namespace + PARAM_URL_STATE_VERSION);
  }
  return table.toString();
}

/**
 * Replace one table's state from an external table-scoped query string.
 * Unknown or malformed versions contribute no recognized state.
 */
export function applyTableUrlState(
  search: string,
  savedSearch: string,
  namespace: string
): string {
  const saved = inspectTableParams(new URLSearchParams(savedSearch), namespace);
  const marker = saved.canonical.get(namespace + PARAM_URL_STATE_VERSION);
  const markerValid = marker === null || marker === CURRENT_URL_STATE_VERSION;

  return writeTableUrlState(
    search,
    namespace,
    (table) => {
      // Snapshot first — deleting while iterating `URLSearchParams.keys()`
      // skips the key that slides into the just-removed slot.
      const stale = new Set(table.keys());
      for (const key of stale) table.delete(key);
      if (!markerValid) return;
      saved.canonical.forEach((value, key) => {
        if (key !== namespace + PARAM_URL_STATE_VERSION) {
          table.append(key, value);
        }
      });
    },
    saved.serializedLength > MAX_TABLE_URL_STATE_LENGTH
  ).search;
}
