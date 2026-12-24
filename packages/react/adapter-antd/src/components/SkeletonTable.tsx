import { Card, ConfigProvider, Flex, Skeleton, Table } from "antd";
import { useContext, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

import { SR_ONLY } from "./srOnly";

function skeletonLineWidth(isActions: boolean, index: number): string {
  if (isActions) return "72px";
  if (index === 0) return "70%";
  return "55%";
}

function skeletonWidth(index: number, total: number): string {
  if (index === 0) return "34%";
  if (index === total - 1) return "12%";
  return `${Math.max(12, Math.floor(72 / Math.max(total - 2, 1)))}%`;
}

const line = (width: string) => (
  <Skeleton.Input active size="small" style={{ width }} />
);

/**
 * Placeholder rows in the table that holds this element, in its own columns.
 * antd gives a table without rows one cell across all of them, with its
 * padding; the rows stand in that table's body in its place.
 */
function RowsInTable({
  columnCount,
  rowCount,
  loadingLabel,
  hasActions,
}: Readonly<{
  columnCount: number;
  rowCount: number;
  loadingLabel: string;
  hasActions: boolean;
}>) {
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
  const contentOf = (at: number) =>
    at < rails
      ? null
      : line(skeletonLineWidth(hasActions && at === cells - 1, at - rails));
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
                      <span
                        role="status"
                        aria-busy="true"
                        aria-live="polite"
                        data-adapttable-part="loading"
                        style={SR_ONLY}
                      >
                        {loadingLabel}
                      </span>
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

export function SkeletonTable({
  columnCount,
  rowCount,
  loadingLabel,
  size,
  bordered,
  hasActions,
  mobile = false,
  inTable = false,
}: Readonly<{
  columnCount: number;
  rowCount: number;
  loadingLabel: string;
  size: "small" | "middle" | "large";
  bordered: boolean;
  hasActions?: boolean;
  mobile?: boolean;
  /** Draw rows alone, in the antd table whose empty view this is. */
  inTable?: boolean;
}>) {
  if (inTable) {
    return (
      <RowsInTable
        columnCount={Math.max(columnCount, 1)}
        rowCount={rowCount}
        loadingLabel={loadingLabel}
        hasActions={hasActions === true}
      />
    );
  }
  const dataColumns = Math.max(columnCount, 1);
  const totalColumns = dataColumns + (hasActions ? 1 : 0);
  const skeletonColumns = Array.from({ length: totalColumns }, (_, i) => {
    const isActions = Boolean(hasActions && i === totalColumns - 1);
    const width = isActions ? "96px" : skeletonWidth(i, dataColumns);
    const lineWidth = skeletonLineWidth(isActions, i);
    return {
      key: `skeleton-${i}`,
      width,
      title: line(lineWidth),
      render: () => line(lineWidth),
    };
  });
  const rows = Array.from({ length: rowCount }, (_, i) => ({
    key: `row-${i}`,
  }));
  const cards = Array.from({ length: rowCount }, (_, row) => row);
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-adapttable-part="loading"
    >
      {mobile ? (
        <Flex vertical gap="small" data-adapttable-part="loading-cards">
          {cards.map((row) => (
            <Card key={row} size="small" data-adapttable-part="loading-card">
              <Flex vertical gap="small">
                {skeletonColumns.slice(0, 4).map((column) => (
                  <div key={column.key}>{column.render()}</div>
                ))}
              </Flex>
            </Card>
          ))}
        </Flex>
      ) : (
        <div data-adapttable-part="loading-table">
          <Table
            columns={skeletonColumns}
            dataSource={rows}
            pagination={false}
            size={size}
            bordered={bordered}
          />
        </div>
      )}
      <span style={SR_ONLY}>{loadingLabel}</span>
    </div>
  );
}
