import {
  selectionObserverIds,
  type SelectionState,
} from "@adapttable/core/binding";
import { useEffect } from "react";

import { useEventCallback } from "../hooks/useEventCallback";

/**
 * Tell the host once which rows start selected, when the table holds the
 * selection. `useSelection` reports every change after that, and a host that
 * holds the ids itself knows them.
 *
 * @param selection - The selection, or `null` while rows cannot be selected.
 * @param controlled - Whether the host holds the ids.
 * @param onSelectionChange - Who to tell.
 */
export function useStartingSelection(
  selection: Pick<SelectionState, "selectedIds"> | null,
  controlled: boolean,
  onSelectionChange: ((ids: string[]) => void) | undefined
): void {
  // Read through a latch: a host's inline handler is new on every render, and
  // one that stores the ids would otherwise be told again without end.
  const report = useEventCallback(() => {
    const ids = selectionObserverIds(controlled, selection?.selectedIds);
    if (ids) onSelectionChange?.(ids);
  });
  const selectable = selection !== null;
  useEffect(() => {
    report();
  }, [controlled, selectable, report]);
}
