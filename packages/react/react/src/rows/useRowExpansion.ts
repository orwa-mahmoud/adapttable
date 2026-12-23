import {
  idSetReader,
  rekeyRowIdSet,
  type RowExpansionState,
  toggleId,
} from "@adapttable/core/binding";
import { useCallback, useMemo, useState } from "react";

import {
  OBSERVED_STORE,
  useControllableStore,
} from "../hooks/useControllableStore";
export type { RowExpansionState } from "@adapttable/core/binding";

/**
 * Headless row-expansion state for `renderRowDetail`: multiple rows may be
 * open at once, keyed by row id so expansion survives sorting and paging
 * (a row that leaves the page simply re-opens when it returns).
 *
 * @param defaultExpandedIds - Row ids whose panel starts open.
 * @param controlled - The host's pair, when it holds the state or wants to
 *   hear of it.
 *
 * @public
 */
export function useRowExpansion(
  defaultExpandedIds?: readonly string[],
  controlled?: {
    expandedRowIds?: readonly string[];
    onExpandedRowIdsChange?: (ids: string[]) => void;
  }
): RowExpansionState {
  const [readIds] = useState(idSetReader);
  const onExpandedRowIdsChange = controlled?.onExpandedRowIdsChange;
  const [expandedIds, store] = useControllableStore<ReadonlySet<string>>(
    () => new Set(defaultExpandedIds),
    {
      value: readIds(controlled?.expandedRowIds),
      onChange:
        onExpandedRowIdsChange && ((next) => onExpandedRowIdsChange([...next])),
    },
    OBSERVED_STORE,
    rekeyRowIdSet
  );

  const isExpanded = useCallback(
    (id: string) => expandedIds.has(id),
    [expandedIds]
  );

  const toggle = useCallback(
    (id: string) => store.update((prev) => toggleId(prev, id)),
    [store]
  );

  return useMemo(
    () => ({ expandedIds, isExpanded, toggle }),
    [expandedIds, isExpanded, toggle]
  );
}
