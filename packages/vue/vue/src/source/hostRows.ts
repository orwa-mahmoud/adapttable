import { computed, type ComputedRef, isReactive } from "vue";

/**
 * The host's rows, followed when the host changes a reactive array itself.
 *
 * A `ref([])` or `reactive([])` keeps its identity through `push`, `splice`,
 * `sort` and an index assignment, while the sources tell new data from old by
 * identity. Such an array is read as a list of its own, made again with each
 * of those changes. Any other array is handed on as it is.
 *
 * @param read - Reads the rows the host passed.
 * @returns The rows the sources read.
 */
export function useHostRows<TRow>(
  read: () => readonly TRow[]
): ComputedRef<readonly TRow[]>;
export function useHostRows<TRow>(
  read: () => readonly TRow[] | undefined
): ComputedRef<readonly TRow[] | undefined>;
export function useHostRows<TRow>(
  read: () => readonly TRow[] | undefined
): ComputedRef<readonly TRow[] | undefined> {
  return computed(() => {
    const rows = read();
    return rows && isReactive(rows) ? [...rows] : rows;
  });
}
