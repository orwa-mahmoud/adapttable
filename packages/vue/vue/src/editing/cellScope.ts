/** What both cell controllers watch about the cell they stand in. */
import { type Ref, type ShallowRef, shallowRef, watch } from "vue";

/**
 * Counts the changes of what is read, so a handler made before a change is
 * told apart from the present one.
 */
export function useRevision(
  read: () => readonly unknown[]
): Readonly<ShallowRef<number>> {
  const revision = shallowRef(0);
  watch(
    read,
    (next, previous) => {
      if (next.some((value, index) => !Object.is(value, previous[index])))
        revision.value++;
    },
    { flush: "sync" }
  );
  return revision;
}

/**
 * Clears a cell's validation once its table's scope is put away.
 *
 * @returns Clears it now, for the cell's own disposal.
 */
export function useClearedValidation(
  active: Readonly<Ref<boolean>>,
  cell: () => {
    readonly rowId: string;
    readonly column: { readonly key: string };
    readonly editing?: {
      readonly validation?: {
        readonly clear: (rowId: string, columnKey: string) => void;
      };
    };
  }
): () => void {
  const clear = () => {
    const { rowId, column, editing } = cell();
    editing?.validation?.clear(rowId, column.key);
  };
  watch(
    active,
    (enabled) => {
      if (!enabled) clear();
    },
    { flush: "sync" }
  );
  return clear;
}
