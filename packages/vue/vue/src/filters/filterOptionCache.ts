/** Table-local loader identity tracking for the neutral filter runtime cache. */
import type { ColumnMetadata, FilterDef, FilterOption } from "@adapttable/core";
type Loader = () => Promise<readonly FilterOption[]>;
/**
 * The loads already asked for, by filter key. A load is forgotten when its
 * filter goes away or brings another loader.
 */
export function createFilterOptionCache<TRow>() {
  const cache = new Map<string, Loader>();
  let previous = new Map<string, unknown>();
  return {
    reconcile(
      columns: readonly ColumnMetadata<TRow>[],
      definitions: readonly FilterDef<TRow>[]
    ): Map<string, Loader> {
      const next = new Map<string, unknown>();
      for (const { key, filter } of columns)
        next.set(
          key,
          (filter as { readonly options?: unknown } | null | undefined)?.options
        );
      // A declared filter replaces its column's shorthand, options included.
      for (const { key, options } of definitions) next.set(key, options);
      for (const key of cache.keys())
        if (next.get(key) !== previous.get(key)) cache.delete(key);
      previous = next;
      return cache;
    },
    clear: (): void => {
      cache.clear();
    },
  };
}
