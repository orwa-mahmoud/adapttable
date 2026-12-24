/**
 * A cache of what the latest rows were drawn with. A live feed keeps bringing
 * rows it has not seen, so the ones drawn longest ago make room.
 */

/** Rows a tree can draw beyond the ones its source counts. */
const NESTED_ROWS = 10_000;

/** A limit no draw of a table with this many source rows reaches. */
export function recentLimit(rowCount: number): number {
  return 2 * rowCount + NESTED_ROWS;
}

/** Read an entry, which counts as drawing it now. */
export function readRecent<T>(
  cache: Map<string, T>,
  key: string
): T | undefined {
  const value = cache.get(key);
  if (value === undefined) return undefined;
  cache.delete(key);
  cache.set(key, value);
  return value;
}

/**
 * Keep an entry, and at most `limit` in all. Give a limit no smaller than what
 * one draw reads, so a draw never drops what it has just kept.
 */
export function keepRecent<T>(
  cache: Map<string, T>,
  key: string,
  value: T,
  limit: number
): void {
  cache.delete(key);
  cache.set(key, value);
  for (const oldest of cache.keys()) {
    if (cache.size <= limit) return;
    cache.delete(oldest);
  }
}
