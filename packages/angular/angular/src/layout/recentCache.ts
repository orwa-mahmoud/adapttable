/**
 * A cache of what the latest rows were drawn with. A live feed keeps bringing
 * rows it has not seen, so the ones drawn longest ago make room.
 */
import { sameFields } from "./sameFields";

/** Rows a tree can draw beyond the ones its source counts. */
const NESTED_ROWS = 10_000;

/**
 * A row's slot props: the ones it was last drawn with while no field changed,
 * so a slot is not told of new props on every check.
 *
 * @param cache - The props of the latest rows, by key.
 * @param key - The row and its place.
 * @param props - The props as they are now.
 * @returns The props to draw with.
 */
export function recentProps<T extends { readonly rowCount: number }>(
  cache: Map<string, T>,
  key: string,
  props: T
): T {
  const before = cache.get(key);
  const kept = before && sameFields(before, props) ? before : props;
  // Drawn now, so it is the last to make room.
  cache.delete(key);
  cache.set(key, kept);
  // No draw of a table with this many source rows reaches the limit, so a
  // draw never drops what it has just kept.
  const limit = 2 * props.rowCount + NESTED_ROWS;
  for (const oldest of cache.keys()) {
    if (cache.size <= limit) break;
    cache.delete(oldest);
  }
  return kept;
}
