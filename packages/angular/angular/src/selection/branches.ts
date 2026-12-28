/**
 * The selection of a tree whose rows stand for everything under them: a parent
 * ticks its whole branch, and shows as partly selected while only some of it
 * is.
 */
import type { TreeEntry } from "@adapttable/core";
import { branchSelection } from "@adapttable/core/binding";
import { computed, type Signal, untracked } from "@angular/core";

import type { RowSelection } from "./selection";

/**
 * The tree a selection reads.
 *
 * @public
 */
export interface SelectionTree<TRow> {
  /** The rows the tree shows. */
  readonly entries: readonly TreeEntry<TRow>[];
  /** Every loaded row, open or folded. */
  readonly allEntries: readonly TreeEntry<TRow>[];
}

/**
 * The tree's entries under the ids the selection holds, for a table whose
 * selection names its rows differently from the table.
 */
export function entriesBySelectionId<TRow>(
  { entries, allEntries }: SelectionTree<TRow>,
  selectionId: (row: TRow) => string
): readonly TreeEntry<TRow>[] {
  const ids = new Map(
    allEntries.map((entry) => [entry.key, selectionId(entry.row)])
  );
  const named = (key: string): string => ids.get(key) ?? key;
  return entries.map((entry) => ({
    ...entry,
    key: named(entry.key),
    path: entry.path.map(named),
    descendantIds: entry.descendantIds.map(named),
  }));
}

/**
 * Read a selection as whole branches while the tree asks for it.
 *
 * @param own - The selection, one row at a time.
 * @param entries - The tree's rows by selection id; `undefined` while a tick
 *   is about the one row.
 * @returns The selection the table draws from.
 */
export function selectionOfBranches<TRow>(
  own: RowSelection,
  entries: Signal<readonly TreeEntry<TRow>[] | undefined>
): RowSelection {
  const branches = computed(() => {
    const drawn = entries();
    return drawn && branchSelection(drawn, own.selectedIds());
  });
  const headerState = computed(
    () => branches()?.headerState ?? own.headerState()
  );
  const isSelected = (id: string): boolean =>
    (branches() ?? own).isSelected(id);
  const toggle = (id: string): void => {
    const now = untracked(branches);
    if (now) own.replace(now.toggled(id));
    else own.toggle(id);
  };
  const toggleAll = (): void => {
    const now = untracked(branches);
    if (now) own.toggleGroupLeaves(now.ids);
    else own.toggleAll();
  };
  return {
    ...own,
    headerState,
    isSelected,
    toggle,
    toggleAll,
    state: computed(() => {
      const now = branches();
      if (!now) return own.state();
      return {
        ...own.state(),
        headerState: now.headerState,
        isSelected: now.isSelected,
        isPartlySelected: now.isPartlySelected,
        toggle,
        toggleAll,
      };
    }),
    rowCheckboxAttrs: (id) => {
      const attrs = own.rowCheckboxAttrs(id);
      const now = branches();
      if (!now) return attrs;
      return {
        ...attrs,
        checked: now.isSelected(id),
        indeterminate: now.isPartlySelected(id),
        onChange: () => {
          toggle(id);
        },
      };
    },
    headerCheckboxAttrs: () => ({
      ...own.headerCheckboxAttrs(),
      checked: headerState() === "all",
      indeterminate: headerState() === "some",
      onChange: toggleAll,
    }),
  };
}
