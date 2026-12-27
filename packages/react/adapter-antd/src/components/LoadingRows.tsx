import { loadingLineWidth, LoadingStatus } from "@adapttable/react/adapter";
import { ConfigProvider } from "antd";
import { useContext, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
  ACTIONS_LINE_WIDTH,
  line,
  type LoadingRowsProps,
} from "./SkeletonTable";

/**
 * Placeholder rows in the table that holds this element, in its own columns.
 * antd gives a table without rows one cell across all of them, with its
 * padding; the rows stand in that table's body in its place.
 */
export function LoadingRows({
  columnCount,
  rowCount,
  loadingLabel,
  hasActions,
}: Readonly<LoadingRowsProps>) {
  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const prefix = getPrefixCls("table");
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const cell = anchor?.closest("td");
  const row = cell?.closest("tr");
  const body = row?.parentElement;
  useLayoutEffect(() => {
    row?.toggleAttribute("hidden", true);
    return () => {
      row?.toggleAttribute("hidden", false);
    };
  }, [row]);
  const actions = hasActions ? 1 : 0;
  const cells = cell?.colSpan ?? 0;
  // The rails before the data, such as the checkboxes, stay blank.
  const rails = Math.max(0, cells - columnCount - actions);
  const contentOf = (at: number) => {
    if (at < rails) return null;
    const isActions = hasActions && at === cells - 1;
    return line(isActions ? ACTIONS_LINE_WIDTH : loadingLineWidth(at - rails));
  };
  return (
    <>
      <span ref={setAnchor} />
      {body
        ? createPortal(
            Array.from({ length: Math.max(rowCount, 1) }, (_, index) => (
              <tr
                key={index}
                className={`${prefix}-row`}
                data-adapttable-part="loading-row"
              >
                {Array.from({ length: cells }, (_cell, at) => (
                  <td
                    key={at}
                    className={`${prefix}-cell`}
                    data-adapttable-part="loading-cell"
                  >
                    {index === 0 && at === 0 ? (
                      <LoadingStatus label={loadingLabel} />
                    ) : null}
                    {contentOf(at)}
                  </td>
                ))}
              </tr>
            )),
            body
          )
        : null}
    </>
  );
}
