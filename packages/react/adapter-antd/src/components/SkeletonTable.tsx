import { featureSlotKey, loadingLineWidth } from "@adapttable/react/adapter";
import { Card, Flex, Skeleton, Table } from "antd";

import { SR_ONLY } from "./srOnly";

export function skeletonLineWidth(isActions: boolean, index: number): string {
  return isActions ? "72px" : loadingLineWidth(index);
}

function skeletonWidth(index: number, total: number): string {
  if (index === 0) return "34%";
  if (index === total - 1) return "12%";
  return `${Math.max(12, Math.floor(72 / Math.max(total - 2, 1)))}%`;
}

/** What the placeholder rows of a table that keeps its header are drawn from. */
export interface LoadingRowsProps {
  readonly columnCount: number;
  readonly rowCount: number;
  readonly loadingLabel: string;
  readonly hasActions: boolean;
}

/** Placeholder rows under a header that stays, which header filters bring. */
export const LOADING_ROWS = /* @__PURE__ */ featureSlotKey<LoadingRowsProps>(
  "antd-loading-rows",
  { single: true }
);

/** One placeholder line. */
export const line = (width: string) => (
  <Skeleton.Input active size="small" style={{ width }} />
);

export function SkeletonTable({
  columnCount,
  rowCount,
  loadingLabel,
  size,
  bordered,
  hasActions,
  mobile = false,
}: Readonly<{
  columnCount: number;
  rowCount: number;
  loadingLabel: string;
  size: "small" | "middle" | "large";
  bordered: boolean;
  hasActions?: boolean;
  mobile?: boolean;
}>) {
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
