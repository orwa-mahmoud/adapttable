import type { SelectionState } from "@adapttable/core/binding";
import { computed } from "vue";

import type { RowSelection } from "./selection";

/** The rows a selection covers, with the two ids each of them goes by. */
export interface RowSelectionIds<TRow> {
  readonly rows: readonly TRow[];
  readonly rowKey: (row: TRow) => string;
  readonly getId: (row: TRow) => string;
}

/**
 * The same selection, asked and told by row key where rows are selected by an
 * id of their own (`selection({ getId })`). What the table draws and what a
 * group or an export names is a row key; the host keeps its own ids.
 */
export function selectionByRowKey<TRow>(
  selection: RowSelection,
  input: () => RowSelectionIds<TRow>
): RowSelection {
  let kept: ReadonlyMap<string, string> = new Map();
  // The same map is handed back while no id differs, so a data write that
  // leaves the ids alone draws no other row again.
  const ids = computed(() => {
    const { rows, rowKey, getId } = input();
    const next = new Map(rows.map((row) => [rowKey(row), getId(row)]));
    if (
      next.size !== kept.size ||
      [...next].some(([key, id]) => kept.get(key) !== id)
    )
      kept = next;
    return kept;
  });
  const idOf = (key: string): string => ids.value.get(key) ?? key;
  const isSelected = (key: string): boolean => selection.isSelected(idOf(key));
  const selectedIds = computed<ReadonlySet<string>>(
    () =>
      new Set(
        [...ids.value]
          .filter(([, id]) => selection.selectedIds.value.has(id))
          .map(([key]) => key)
      )
  );
  return {
    ...selection,
    selectedIds,
    isSelected,
    toggle: (key) => {
      selection.toggle(idOf(key));
    },
    replace: (keys) => {
      selection.replace(keys?.map(idOf));
    },
    toggleGroupLeaves: (keys) => {
      selection.toggleGroupLeaves(keys.map(idOf));
    },
    rowCheckboxAttrs: (key) => selection.rowCheckboxAttrs(idOf(key)),
    state: computed((): SelectionState => {
      const state = selection.state.value;
      return {
        ...state,
        selectedIds: selectedIds.value,
        isSelected,
        toggle: (key) => {
          state.toggle(idOf(key));
        },
        replace: (keys) => {
          state.replace(keys?.map(idOf));
        },
        toggleGroupLeaves: (keys) => {
          state.toggleGroupLeaves(keys.map(idOf));
        },
      };
    }),
  };
}
