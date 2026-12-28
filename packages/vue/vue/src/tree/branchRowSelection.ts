/**
 * The selection of a tree whose parents stand for everything under them. The
 * tree feature brings it, so a table without one never loads it.
 */
import type { TreeEntry } from "@adapttable/core";
import { branchSelection, type SelectionState } from "@adapttable/core/binding";
import { computed, type ComputedRef } from "vue";

import type { Attrs } from "../attrs";
import type { SelectionCheckboxAttrs } from "../selection/checkboxControl";
import type { RowSelection } from "../selection/selection";

/** What a row's checkbox shows. */
type Mark = "all" | "some" | "none";

/**
 * The same selection, where ticking a row ticks its whole branch and a parent
 * says when only some of it is ticked.
 *
 * @param own - The table's selection, by row key.
 * @param entries - The tree as it is drawn, folded rows named by their parents.
 */
export function branchRowSelection<TRow>(
  own: RowSelection,
  entries: () => readonly TreeEntry<TRow>[]
): RowSelection {
  const branches = computed(() =>
    branchSelection(entries(), own.selectedIds.value)
  );
  // Each row reads its own mark, so a tick draws the rows it changes alone.
  const marks = new Map<string, ComputedRef<Mark>>();
  const markOf = (id: string): Mark => {
    let mark = marks.get(id);
    if (!mark) {
      mark = computed(() => {
        if (branches.value.isSelected(id)) return "all";
        return branches.value.isPartlySelected(id) ? "some" : "none";
      });
      marks.set(id, mark);
    }
    return mark.value;
  };
  const headerState = computed(() => branches.value.headerState);
  const isSelected = (id: string): boolean => markOf(id) === "all";
  const isPartlySelected = (id: string): boolean => markOf(id) === "some";
  const toggle = (id: string): void => own.replace(branches.value.toggled(id));
  const toggleAll = (): void => own.toggleGroupLeaves(branches.value.ids);
  return {
    ...own,
    headerState,
    isSelected,
    toggle,
    toggleAll,
    state: computed((): SelectionState => {
      const state = own.state.value;
      return {
        ...state,
        headerState: headerState.value,
        isSelected,
        isPartlySelected,
        // The state's own actions, which stop with the view they came with.
        toggle: (id) => state.replace(branches.value.toggled(id)),
        toggleAll: () => state.toggleGroupLeaves(branches.value.ids),
      };
    }),
    rowCheckboxAttrs: (id) => ({
      ...checkboxFrame(own.rowCheckboxAttrs(id)),
      get checked() {
        return isSelected(id);
      },
      get indeterminate() {
        return isPartlySelected(id);
      },
      onChange: () => {
        // A control kept from a row that has left the tree does nothing.
        if (branches.value.ids.includes(id)) toggle(id);
      },
    }),
    headerCheckboxAttrs: () => ({
      ...checkboxFrame(own.headerCheckboxAttrs()),
      get checked() {
        return headerState.value === "all";
      },
      get indeterminate() {
        return headerState.value === "some";
      },
      onChange: toggleAll,
    }),
  };
}

/** A checkbox's attributes, but not what it shows and does. */
function checkboxFrame(attrs: SelectionCheckboxAttrs): Attrs {
  return Object.fromEntries(
    Object.keys(attrs)
      .filter((key) => !LIVE.has(key))
      .map((key) => [key, attrs[key]])
  );
}
const LIVE: ReadonlySet<string> = /* @__PURE__ */ new Set([
  "checked",
  "indeterminate",
  "onChange",
]);
