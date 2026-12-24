/** Loading skeleton for the table and the card list. */
import type { KitLoadingProps } from "@adapttable/react/adapter";
import {
  Box,
  Card,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@mui/material";

/** Inline equivalent of `@mui/utils` visuallyHidden (avoids an extra dep). */
const srOnly = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
} as const;

/** The first column holds the row's title, so its bar is the longest. */
const lineWidth = (column: number) => (column === 0 ? "70%" : "55%");

/** One placeholder line, in a cell of the skeleton or of the table itself. */
export const loadingLine = (width: string) => (
  <Skeleton variant="text" width={width} />
);

/** Skeleton loading placeholder. */
export function LoadingState({
  rows,
  columns,
  loadingLabel,
  mobile = false,
}: Readonly<KitLoadingProps>) {
  const columnKeys = Array.from({ length: Math.max(columns, 1) }, (_, c) => c);
  const rowKeys = Array.from({ length: rows }, (_, r) => r);
  return (
    <Box
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-adapttable-part="loading"
      data-testid="adapttable-loading"
    >
      {mobile ? (
        <Stack data-adapttable-part="loading-cards" useFlexGap spacing={1.5}>
          {rowKeys.map((r) => (
            <Card
              key={r}
              variant="outlined"
              data-adapttable-part="loading-card"
              sx={{ p: 2 }}
            >
              {columnKeys.slice(0, 4).map((c) => (
                <Skeleton key={c} variant="text" width={lineWidth(c)} />
              ))}
            </Card>
          ))}
        </Stack>
      ) : (
        <Table aria-hidden="true" data-adapttable-part="loading-table">
          <TableHead>
            <TableRow>
              {columnKeys.map((c) => (
                <TableCell key={c}>
                  <Skeleton variant="text" width={lineWidth(c)} />
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rowKeys.map((r) => (
              <TableRow key={r}>
                {columnKeys.map((c) => (
                  <TableCell key={c}>{loadingLine(lineWidth(c))}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {loadingLabel ? (
        <Box component="span" sx={srOnly}>
          {loadingLabel}
        </Box>
      ) : null}
    </Box>
  );
}
