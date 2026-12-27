/** The window of a grouped desktop table, and the swap a print needs. */
import {
  FeatureSlot,
  KEYED_WINDOW,
  type KeyedWindow,
  type KeyedWindowSlotProps,
  slotRender,
  useFeatureSlotFilled,
} from "@adapttable/react/adapter";
import { type ReactNode, useMemo } from "react";

import { ANTD_GROUP_ROWS } from "./antdGroupRows";
import { KeyedScrollRegistration } from "./antdRowScroll";
import {
  ANTD_ROW_WINDOW,
  type AntdRowWindowProps,
  type DrawnPart,
  type GroupRowWindow,
} from "./antdRowWindowSlot";
import { useAntdBodyBox, useAntdDrawnBox } from "./antdScrollBox";
import { buildWindowedDataSource } from "./components/grouping";

/** Every row, on the screen. */
const UNWINDOWED: DrawnPart = {
  groupRows: ANTD_GROUP_ROWS,
  window: undefined,
  printing: false,
};

/** The height a grouped table's row is taken to have until it is measured. */
const GROUPED_ROW_SIZE_PX = 56;

/** The window as one object for as long as it draws the same entries. */
function useGroupRowWindow(
  window: KeyedWindow | undefined
): GroupRowWindow | undefined {
  const windowed = window !== undefined;
  const first = window?.indices[0] ?? 0;
  const count = window?.indices.length ?? 0;
  const paddingTop = window?.paddingTop ?? 0;
  const paddingBottom = window?.paddingBottom ?? 0;
  const measureElement = window?.measureElement;
  return useMemo<GroupRowWindow | undefined>(
    () =>
      windowed
        ? {
            records: (entries) =>
              buildWindowedDataSource(
                entries.slice(first, first + count),
                paddingTop,
                paddingBottom
              ),
            rowAttrs: (antdIndex, pinnedAbove) => {
              if (antdIndex === undefined) return undefined;
              const spacers = paddingTop > 0 ? 1 : 0;
              const drawn = antdIndex - pinnedAbove - spacers;
              if (drawn < 0 || drawn >= count) return undefined;
              return { ref: measureElement, "data-index": first + drawn };
            },
          }
        : undefined,
    [windowed, first, count, paddingTop, paddingBottom, measureElement]
  );
}

/** Hands the table the part of it that is drawn. */
function DrawnRows({
  window,
  printing,
  children,
}: Readonly<{
  window: KeyedWindow | undefined;
  printing: boolean;
  children: (drawn: DrawnPart) => ReactNode;
}>): ReactNode {
  const rows = useGroupRowWindow(window);
  return children({ groupRows: ANTD_GROUP_ROWS, window: rows, printing });
}

/**
 * Window a grouped desktop table's entries through `KEYED_WINDOW`, which only
 * `virtualize` fills, and follow the page's printing for every body.
 */
function AntdRowWindow({
  entries,
  enabled,
  printable,
  rowScroll,
  rootRef,
  inBox,
  estimateRowSize = GROUPED_ROW_SIZE_PX,
  overscan,
  scrollMargin,
  children,
}: AntdRowWindowProps): ReactNode {
  const filled = useFeatureSlotFilled(KEYED_WINDOW);
  const drawnBox = useAntdDrawnBox(rowScroll.table, rootRef);
  const bodyBox = useAntdBodyBox(rowScroll.table);
  // The window measures a new list of keys from the start.
  const keys = useMemo(
    () => entries?.map((entry) => entry.key) ?? [],
    [entries]
  );
  if (!filled) {
    return <>{children(UNWINDOWED)}</>;
  }
  const slotProps: KeyedWindowSlotProps = {
    keys,
    enabled,
    estimateSize: estimateRowSize,
    overscan,
    scrollMargin,
    getScrollElement: inBox ? bodyBox : undefined,
    listRoot: rootRef,
    printBox: printable ? drawnBox : undefined,
    children: ({ printing = false, ...window }) => (
      <>
        <DrawnRows
          window={enabled && window.enabled && !printing ? window : undefined}
          printing={printing}
        >
          {children}
        </DrawnRows>
        <KeyedScrollRegistration
          targetRef={rowScroll.groups}
          keys={keys}
          keyed={window}
        />
      </>
    ),
  };
  return <FeatureSlot slot={KEYED_WINDOW} props={slotProps} />;
}

/** What antd's grouping and `virtualize` bring to the desktop table. */
export const ANTD_ROW_WINDOW_RENDER = /* @__PURE__ */ slotRender(
  ANTD_ROW_WINDOW,
  (props) => <AntdRowWindow {...props} />
);
