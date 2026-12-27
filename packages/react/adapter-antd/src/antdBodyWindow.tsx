/** The part of a table's rows antd draws now: its window, and its printing. */
import {
  type DataTableShellResult,
  type FeatureProps,
  FeatureSlot,
  GROUPING_STATE,
  type GroupingState,
  isBodyEligible,
  type KitTableProps,
  useFeatureSlotFilled,
  useFeatureState,
} from "@adapttable/react/adapter";
import type { ReactNode } from "react";

import { type AntdRowScroll, useAntdRowScrollHandles } from "./antdRowScroll";
import { ANTD_ROW_WINDOW, type DrawnPart } from "./antdRowWindowSlot";

/** Everything, on the screen. */
const WHOLE: DrawnPart = {
  groupRows: undefined,
  window: undefined,
  printing: false,
};

/**
 * Hands a body the part of the rows to draw, the table's groups and the
 * handles find scrolls it by.
 */
export function AntdBodyWindow<TRow>({
  view,
  props,
  children: draw,
}: Readonly<{
  view: DataTableShellResult<TRow>;
  props: KitTableProps<TRow> & FeatureProps<TRow>;
  children: (
    drawn: DrawnPart,
    grouping: GroupingState<TRow> | undefined,
    rowScroll: AntdRowScroll
  ) => ReactNode;
}>): ReactNode {
  const rowScroll = useAntdRowScrollHandles();
  const grouping = useFeatureState(GROUPING_STATE) as
    GroupingState<TRow> | undefined;
  const { chrome } = view;
  const filled = useFeatureSlotFilled(ANTD_ROW_WINDOW);
  const windows = props.virtualize === true;
  const body: ReactNode = filled ? (
    <FeatureSlot
      slot={ANTD_ROW_WINDOW}
      props={{
        entries: grouping?.entries,
        // A grouped page is eligible like any long list: its headers and
        // footers outgrow the page size.
        enabled:
          windows &&
          chrome.body === "desktop" &&
          grouping !== undefined &&
          isBodyEligible({ ...chrome, grouping, tree: undefined }),
        printable: windows,
        rowScroll,
        rootRef: chrome.rootRef,
        inBox: props.maxHeight != null,
        estimateRowSize: props.estimateRowSize,
        overscan: props.virtualOverscan,
        scrollMargin: props.virtualScrollMargin,
        children: (drawn) => draw(drawn, grouping, rowScroll),
      }}
    />
  ) : (
    draw(WHOLE, grouping, rowScroll)
  );
  return body;
}
