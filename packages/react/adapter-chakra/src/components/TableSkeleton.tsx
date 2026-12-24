/** Loading skeleton for the table and the card list. */
import type { KitLoadingProps } from "@adapttable/react/adapter";
import { Card, Skeleton, Stack, Table, VisuallyHidden } from "@chakra-ui/react";

/** The first column holds the row's title, so its bar is the longest. */
const lineWidth = (column: number) => (column === 0 ? "70%" : "55%");

/** One placeholder line, in a cell of the skeleton or of the table itself. */
export const loadingLine = (width: string) => (
  <Skeleton height="14px" width={width} />
);

/** Skeleton loading rows. */
export function LoadingState({
  rows,
  columns,
  loadingLabel,
  mobile = false,
}: Readonly<KitLoadingProps>) {
  const columnKeys = Array.from({ length: Math.max(columns, 1) }, (_, c) => c);
  const rowKeys = Array.from({ length: rows }, (_, r) => r);
  return (
    <Stack
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-adapttable-part="loading"
      data-testid="adapttable-loading"
    >
      {mobile ? (
        <Stack data-adapttable-part="loading-cards" gap={3}>
          {rowKeys.map((r) => (
            <Card.Root
              key={r}
              variant="outline"
              data-adapttable-part="loading-card"
            >
              <Card.Body gap={3} p={4}>
                {columnKeys.slice(0, 4).map((c) => (
                  <Skeleton key={c} height="14px" width={lineWidth(c)} />
                ))}
              </Card.Body>
            </Card.Root>
          ))}
        </Stack>
      ) : (
        <Table.Root aria-hidden="true" data-adapttable-part="loading-table">
          <Table.Header>
            <Table.Row>
              {columnKeys.map((c) => (
                <Table.ColumnHeader key={c}>
                  <Skeleton height="14px" width={lineWidth(c)} />
                </Table.ColumnHeader>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rowKeys.map((r) => (
              <Table.Row key={r}>
                {columnKeys.map((c) => (
                  <Table.Cell key={c}>{loadingLine(lineWidth(c))}</Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      )}
      {loadingLabel ? <VisuallyHidden>{loadingLabel}</VisuallyHidden> : null}
    </Stack>
  );
}
