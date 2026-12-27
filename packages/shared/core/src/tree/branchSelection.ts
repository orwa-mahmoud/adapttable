/**
 * Selecting whole branches of a tree: a parent stands for everything under it,
 * open or folded, and shows as partly selected while only some of it is.
 */
import type { HeaderSelectionState } from "../selection/selectionState";
import type { TreeEntry } from "./treeRows";

/** What the checkboxes of a tree show and do, over one set of selected ids. */
export interface BranchSelection {
  /** Every loaded row's id, open or folded: what "select all" covers. */
  readonly ids: readonly string[];
  /** Whether every, some or none of the tree is selected. */
  readonly headerState: HeaderSelectionState;
  /** Whether a row is selected, itself or by everything under it. */
  readonly isSelected: (id: string) => boolean;
  /** Whether a row is not selected and something under it is. */
  readonly isPartlySelected: (id: string) => boolean;
  /**
   * The selected ids once a row was ticked: its branch joins or leaves with
   * it, a parent joins with the last of its rows and leaves with the first.
   */
  readonly toggled: (id: string) => string[];
}

/** Whether every, some or none of the ids are selected. */
function stateOf(
  ids: readonly string[],
  selected: ReadonlySet<string>
): HeaderSelectionState {
  const some = ids.some((id) => selected.has(id));
  if (!some) return "none";
  return ids.every((id) => selected.has(id)) ? "all" : "some";
}

/**
 * Read a selection as branches of a tree.
 *
 * @typeParam TRow - The row type.
 * @param entries - The tree as it is drawn.
 * @param selected - The selected ids.
 * @returns What the tree's checkboxes show and do.
 *
 * @public
 */
export function branchSelection<TRow>(
  entries: readonly TreeEntry<TRow>[],
  selected: ReadonlySet<string>
): BranchSelection {
  const byId = new Map(entries.map((entry) => [entry.key, entry]));
  const under = (id: string) => byId.get(id)?.descendantIds ?? [];
  const ids = entries
    .filter((entry) => entry.level === 0)
    .flatMap((entry) => [entry.key, ...entry.descendantIds]);
  // A parent goes by the rows under it: some that arrived after its tick, or
  // that the host left out, are not selected with it.
  const isSelected = (id: string) => {
    const branch = under(id);
    if (branch.length === 0) return selected.has(id);
    return stateOf(branch, selected) === "all";
  };
  return {
    ids,
    headerState: stateOf(ids, selected),
    isSelected,
    isPartlySelected: (id) =>
      !isSelected(id) &&
      (selected.has(id) || stateOf(under(id), selected) === "some"),
    toggled: (id) => {
      const next = new Set(selected);
      const branch = [id, ...under(id)];
      const above = [...(byId.get(id)?.path ?? [])].reverse();
      if (isSelected(id)) {
        for (const left of [...branch, ...above]) next.delete(left);
        return [...next];
      }
      for (const joined of branch) next.add(joined);
      for (const parent of above) {
        if (stateOf(under(parent), next) !== "all") break;
        next.add(parent);
      }
      return [...next];
    },
  };
}
