/**
 * Virtualization for the antd table.
 *
 * antd windows its desktop rows through its own virtual `<Table>`, so the
 * feature brings the plain chrome body (no shared row virtualizer) with the
 * page sentinel off while antd's scroller drives paging, and the keyed window
 * the grouped list and the cards window through.
 */
import {
  CHROME_BODY,
  type ChromeBodyDraw,
  type ChromeBodySlotProps,
  coreVirtualize,
  FEATURE_NOTICES_RENDER,
  GROUPING_STATE,
  RowScrollContext,
  slotRender,
  type StaticTableFeature,
  useFeatureState,
  usePlainChromeBodyData,
} from "@adapttable/react/adapter";
import type { VirtualizeOptions } from "@adapttable/react/features";
import { KEYED_WINDOW_RENDER } from "@adapttable/react/window";
import { type ReactNode, useCallback } from "react";

import { scrollAntdRow, useAntdRowScrollHandles } from "./antdRowScroll";
import { ANTD_ROW_WINDOW_RENDER } from "./antdRowWindow";

function AntdChromeBody<TRow>({
  chrome,
  props,
  children,
}: Readonly<ChromeBodySlotProps<TRow>>): ReactNode {
  const body = usePlainChromeBodyData(chrome, props);
  const rowScroll = useAntdRowScrollHandles();
  const getRowId = chrome.getRowId;
  // antd's own virtual `<Table>` windows flat desktop rows and pages from its
  // scroller. Whichever window is live, a row outside it is scrolled to.
  const grouped = useFeatureState(GROUPING_STATE) !== undefined;
  const nativeVirtual =
    chrome.body === "desktop" && !grouped && !chrome.isPaged;
  const scrollToRow = useCallback(
    (row: TRow) => scrollAntdRow(rowScroll, getRowId(row)),
    [rowScroll, getRowId]
  );
  return (
    <RowScrollContext.Provider value={scrollToRow}>
      {children(nativeVirtual ? { ...body, canLoadMore: false } : body)}
    </RowScrollContext.Provider>
  );
}

const DRAWS = [
  /* @__PURE__ */ slotRender<ChromeBodyDraw>(CHROME_BODY, (slotProps) => (
    <AntdChromeBody {...slotProps} />
  )),
  KEYED_WINDOW_RENDER,
  ANTD_ROW_WINDOW_RENDER,
  FEATURE_NOTICES_RENDER,
];

/**
 * Window the rows: antd's virtual table on the desktop, the keyed window for
 * the grouped list and the cards.
 *
 * @public
 */
export function virtualize(
  options: VirtualizeOptions = true
): StaticTableFeature {
  return {
    ...coreVirtualize(options),
    renders: DRAWS,
  };
}
