/**
 * Row selection — mounts only when a selection-owning feature is composed.
 */

import { sourceCapabilities } from "@adapttable/core";
import { branchSelection, selectionResetKey } from "@adapttable/core/binding";
import { type ReactNode, useMemo, useState } from "react";

import { useLatest } from "../hooks/useLatest";
import { type SelectionState, useSelection } from "../selection/useSelection";
import { useStartingSelection } from "../selection/useStartingSelection";
import { useFeatureState } from "./featureState";
import { slotRender } from "./providers";
import {
  type ChromeExtraDraw,
  type ChromeExtraSlotProps,
  SELECTION_LIVE,
} from "./slotKeys";
import { TREE_STATE, type TreeState } from "./stateKeys";

/**
 * The selection of a tree whose rows stand for everything under them; the
 * selection itself on every other table.
 */
function useBranches<TRow>(
  own: SelectionState,
  tree: TreeState<TRow> | undefined
): SelectionState {
  const entries = tree?.selectDescendants === true ? tree.entries : undefined;
  const latest = useLatest({ own, entries });
  const [actions] = useState(() => ({
    // Stable: the cards hold it, and draw again when it changes.
    toggle: (id: string) => {
      const { own: now, entries: drawn = [] } = latest.current;
      now.replace(branchSelection(drawn, now.selectedIds).toggled(id));
    },
    toggleAll: () => {
      const { own: now, entries: drawn = [] } = latest.current;
      now.toggleGroupLeaves(branchSelection(drawn, now.selectedIds).ids);
    },
  }));
  return useMemo(() => {
    if (!entries) return own;
    const { headerState, isSelected, isPartlySelected } = branchSelection(
      entries,
      own.selectedIds
    );
    return {
      ...own,
      ...actions,
      headerState,
      isSelected,
      isPartlySelected,
    };
  }, [own, entries, actions]);
}

function LiveSelection<TRow>({
  chrome,
  props,
  children,
}: ChromeExtraSlotProps<TRow>): ReactNode {
  const getId = chrome.getRowId;
  const { onSelectionChange, selectedIds } = props;
  const resetKey = selectionResetKey(chrome.source);
  const tree = useFeatureState(TREE_STATE) as TreeState<TRow> | undefined;
  // Select all covers the rows a tree shows, not its roots alone.
  const rows = useMemo(
    () => tree?.entries.map((entry) => entry.row) ?? chrome.source.rows,
    [tree?.entries, chrome.source.rows]
  );
  const own = useSelection({
    rows,
    getId,
    resetKey,
    selectedIds,
    defaultSelectedIds: props.defaultSelectedIds,
    onSelectionChange,
    acrossPages: sourceCapabilities(chrome.source).selectAcrossPages,
  });
  const selection = useBranches(own, tree);
  useStartingSelection(selection, selectedIds !== undefined, onSelectionChange);
  return children({
    ...chrome,
    table: { ...chrome.table, selection },
  });
}

/** Shared live render so `selection()` and `bulkActions()` share one hook. */
export const SELECTION_LIVE_RENDER = slotRender<ChromeExtraDraw>(
  SELECTION_LIVE,
  (props) => <LiveSelection {...props} />
);
