/**
 * The box antd scrolls a desktop table's rows in.
 *
 * antd draws that box itself, so the table's shared scroll callback never
 * reaches it. These effects find it through antd's table handle, and load
 * further pages by its scrolling rather than the page's.
 */
import { useEventCallback, watchBoxEnd } from "@adapttable/react/adapter";
import { ConfigProvider } from "antd";
import {
  type RefCallback,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
} from "react";

import type { AntdTableRef } from "./antdRowScroll";

/** antd's class, after the table's own, on each box it scrolls rows in. */
const BOX_CLASS = {
  /** Every row, under a height the host gave. */
  body: "body",
  /** The rows antd's own virtual list has in view. */
  virtual: "tbody-virtual-holder",
} as const;

/** What {@link useAntdScrollBox} follows. */
interface AntdScrollBoxOptions {
  /** antd's table handle. */
  readonly table: RefObject<AntdTableRef | null>;
  /** Which box holds the rows; nothing when they scroll with the page. */
  readonly kind: keyof typeof BOX_CLASS | undefined;
  /** The table's shared scroll callback, which loads pages for a plain box. */
  readonly attach: RefCallback<HTMLElement>;
  /** Whether a page is left to load. */
  readonly hasNextPage: boolean;
  /** Load it. */
  readonly loadNext: () => void;
  /** Rows drawn so far: each page that adds some watches the box anew. */
  readonly rowCount: number;
}

/** Hand a plain box to the table, and page a virtual one by its own end. */
export function useAntdScrollBox({
  table,
  kind,
  attach,
  hasNextPage,
  loadNext,
  rowCount,
}: AntdScrollBoxOptions): void {
  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const prefix = getPrefixCls("table");
  const onNearEnd = useEventCallback(loadNext);
  useEffect(() => {
    if (kind !== "body") return undefined;
    attach(boxOf(table.current, `${prefix}-${BOX_CLASS.body}`));
    return () => {
      attach(null);
    };
  }, [attach, kind, prefix, table]);
  useEffect(() => {
    if (kind !== "virtual" || !hasNextPage) return undefined;
    const box = boxOf(table.current, `${prefix}-${BOX_CLASS.virtual}`);
    return box ? watchBoxEnd(box, onNearEnd) : undefined;
  }, [hasNextPage, kind, onNearEnd, prefix, rowCount, table]);
}

/** Reads the box antd scrolls a table's rows in, under a height of its own. */
export function useAntdBodyBox(
  tableRef: RefObject<AntdTableRef | null>
): () => HTMLElement | null {
  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const prefix = getPrefixCls("table");
  return useCallback(
    () => boxOf(tableRef.current, `${prefix}-${BOX_CLASS.body}`),
    [prefix, tableRef]
  );
}

/** Reads the box the rows on screen scroll in, whichever body draws them. */
export function useAntdDrawnBox(
  tableRef: RefObject<AntdTableRef | null>,
  rootRef: RefObject<HTMLElement | null>
): () => HTMLElement | null {
  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const prefix = getPrefixCls("table");
  return useCallback(() => {
    const drawn = tableRef.current;
    // Without antd's table the rows are cards, whose box carries this part.
    if (!drawn) {
      return (
        rootRef.current?.querySelector<HTMLElement>(
          '[data-adapttable-part="scroll-box"]'
        ) ?? null
      );
    }
    return (
      boxOf(drawn, `${prefix}-${BOX_CLASS.body}`) ??
      boxOf(drawn, `${prefix}-${BOX_CLASS.virtual}`)
    );
  }, [prefix, rootRef, tableRef]);
}

/** The table's own box: a table nested in a row comes after it. */
function boxOf(
  table: AntdTableRef | null,
  className: string
): HTMLElement | null {
  return (
    table?.nativeElement.querySelector<HTMLElement>(`.${className}`) ?? null
  );
}
