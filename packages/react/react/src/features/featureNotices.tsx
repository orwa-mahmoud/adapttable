/**
 * What a table says when a feature it composes cannot run: a window over a
 * table that pages, pins under grouped rows, an export that covers the page
 * alone.
 *
 * Every feature a notice is about brings one chrome stage that raises them,
 * and the status strip reads them for itself. A table that composes none of
 * these has nothing to say and carries none of it.
 */

import type { FeatureNotice } from "@adapttable/core";
import {
  applyFeatureNoticesAttribute,
  chromeFeatureNotices,
  liveStageKey,
} from "@adapttable/core/binding";
import { parseGroupBy } from "@adapttable/core/grouping";
import { type ReactNode, type RefObject, useEffect, useMemo } from "react";

import { useFeatureState } from "./featureState";
import { slotRender } from "./providers";
import { ROW_REORDER } from "./rowReorderKey";
import type { ChromeExtraSlotProps } from "./slotKeys";

/** One stage, however many of the composed features bring it. */
const FEATURE_NOTICES_STAGE = liveStageKey<ChromeExtraSlotProps<unknown>>(
  "feature-notices",
  { reads: [], writes: "featureNotices", phase: "chrome" }
);

/** Take the notices off the root the table draws now. */
function clearNotices(root: RefObject<HTMLElement | null>): void {
  applyFeatureNoticesAttribute(root.current, []);
}

/**
 * The composed features that cannot run, named on the table's root too.
 *
 * @param chrome - The table's chrome.
 * @param props - The props the chrome was built with.
 * @returns The notices, in a stable order.
 */
export function useFeatureNotices<TRow>(
  chrome: ChromeExtraSlotProps<TRow>["chrome"],
  props: ChromeExtraSlotProps<TRow>["props"]
): readonly FeatureNotice[] {
  const { rootRef, allColumns } = chrome;
  const { labels } = chrome.table;
  const {
    virtualize,
    pinnedRowIds,
    onPinnedRowIdsChange,
    onCellEdit,
    rowEditing,
    onRowEdit,
    batchEditing,
    onBatchEdit,
    exportCsv,
    getChildren,
    getParentId,
  } = props;
  // The host's own source: a grouped or tree view presents another one.
  const { paginationMode, allFilteredRows, groups, total, capabilities } =
    props.source;
  const rowReorderRequested = useFeatureState(ROW_REORDER) !== undefined;
  const groupBy = props.groupBy ?? props.source.groupBy;
  const featureNotices = useMemo(
    () =>
      chromeFeatureNotices({
        options: {
          virtualize,
          pinnedRowIds,
          onPinnedRowIdsChange,
          onCellEdit,
          rowEditing,
          onRowEdit,
          batchEditing,
          onBatchEdit,
          exportCsv,
        },
        source: {
          paginationMode,
          allFilteredRows,
          groups,
          total,
          capabilities,
        },
        groupByKeys: parseGroupBy(groupBy),
        rowReorderRequested,
        nestedArmed: getChildren !== undefined || getParentId !== undefined,
        hasEditableColumn: allColumns.some((column) => column.editable),
        labels,
      }),
    [
      virtualize,
      pinnedRowIds,
      onPinnedRowIdsChange,
      onCellEdit,
      rowEditing,
      onRowEdit,
      batchEditing,
      onBatchEdit,
      exportCsv,
      paginationMode,
      allFilteredRows,
      groups,
      total,
      capabilities,
      groupBy,
      rowReorderRequested,
      getChildren,
      getParentId,
      allColumns,
      labels,
    ]
  );
  // After every commit: a table can swap its root (loading to rows).
  useEffect(() => {
    applyFeatureNoticesAttribute(rootRef.current, featureNotices);
  });
  useEffect(
    () => () => {
      clearNotices(rootRef);
    },
    [rootRef]
  );
  return featureNotices;
}

function LiveFeatureNotices<TRow>({
  chrome,
  props,
  children,
}: Readonly<ChromeExtraSlotProps<TRow>>): ReactNode {
  return children({
    ...chrome,
    featureNotices: useFeatureNotices(chrome, props),
  });
}

/**
 * What raises the notices of features that cannot run. A kit that builds a
 * feature of its own from core's factory adds it to that feature's `renders`,
 * as the shipped features do; several features may bring it.
 *
 * @public
 */
export const FEATURE_NOTICES_RENDER = /* @__PURE__ */ slotRender(
  FEATURE_NOTICES_STAGE,
  (props) => <LiveFeatureNotices {...props} />
);
