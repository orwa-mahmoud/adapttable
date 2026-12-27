/**
 * Chrome-body path with no `@tanstack/react-virtual`.
 *
 * The base table graph is allowed to reach this file. Virtualization lives in
 * {@link ./useVirtualChromeBodyData} and is mounted only by the virtualize
 * feature's in-tree body.
 */

import { bodyCanLoadMore, resolveVirtualRows } from "@adapttable/core/binding";
import { useMemo, useState } from "react";

import type { TableChrome } from "../chrome/tableChromeContract";
import { useKept } from "../hooks/useKept";
import { unmeasuredElementRef } from "../layout/useOffsetHeight";
import type { BaseDataTableProps } from "../props";
import {
  type ChromeBodyData,
  NO_ROWS,
  useBodyChrome,
  useBodyLoadMore,
  useFetchNextPage,
  usePinnedScrollRows,
} from "./chromeBodyShared";

const NO_WINDOW = {
  enabled: false,
  rows: NO_ROWS,
  paddingTop: 0,
  paddingBottom: 0,
};

/**
 * Infinite-scroll sentinel, pinned-row partition, and a disabled
 * virtualization result — every row, no spacers, no measurement.
 *
 * @public
 */
export function usePlainChromeBodyData<TRow>(
  chrome: TableChrome<TRow>,
  props: BaseDataTableProps<TRow>
): ChromeBodyData<TRow> {
  const body = useBodyChrome(chrome);
  const { rowKey } = props;
  const fetchNext = useFetchNextPage(body);
  const { editingRows, errorState, getRowId } = chrome;
  const preparedRows = useMemo(
    () =>
      errorState && !errorState.keepsRows
        ? undefined
        : resolveVirtualRows(editingRows, getRowId),
    [editingRows, errorState, getRowId]
  );
  const partitioned = usePinnedScrollRows(body, rowKey);
  const canLoadMore = bodyCanLoadMore(body);
  const bounded = props.maxHeight != null && !body.isPaged;
  const [box, setBox] = useState<HTMLElement | null>(null);
  const loadMoreRef = useBodyLoadMore(body, fetchNext, canLoadMore, box);

  return useKept({
    preparedRows,
    virtualization: NO_WINDOW,
    groupingEntries: body.grouping?.entries,
    treeEntries: body.tree?.entries,
    loadMoreRef,
    canLoadMore,
    virtualScrollRef: bounded ? setBox : unmeasuredElementRef,
    pinnedTopRows: partitioned.top,
    pinnedBottomRows: partitioned.bottom,
    pinnedSummaryTop: chrome.pinnedRows?.top ?? NO_ROWS,
    pinnedSummaryBottom: chrome.pinnedRows?.bottom ?? NO_ROWS,
  });
}
