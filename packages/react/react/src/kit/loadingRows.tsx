/** Placeholder rows under a header that stays while its rows load. */
import type { ReactElement, ReactNode } from "react";

import type { SharedTableRenderProps } from "../tableRenderProps";
import { ColumnSpacer } from "../virtual/ColumnSpacer";
import { loadingLineWidth } from "./loadingStatus";

/** The part names of the placeholder rows, as in a kit's own skeleton. */
const LOADING_ROW = "loading-row";
const LOADING_CELL = "loading-cell";

type LoadingTable<TRow> = Parameters<
  NonNullable<SharedTableRenderProps<TRow>["loadingRows"]>
>[0];

/** Placeholder rows in the table's columns, its rails left blank. */
export function LoadingRows<TRow>({
  Row,
  Cell,
  columns,
  leading,
  spacers,
  actions,
  count,
  line,
}: Readonly<
  LoadingTable<TRow> & {
    /** How many rows to draw. */
    count: number;
    /** One cell's placeholder line, at a width of the cell's. */
    line: (width: string) => ReactNode;
  }
>): ReactElement {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <Row
          key={index}
          kind="extra"
          data-adapttable-part={LOADING_ROW}
          aria-hidden="true"
        >
          {Array.from({ length: leading }, (_rail, rail) => (
            <Cell key={rail} kind="lead" data-adapttable-part={LOADING_CELL} />
          ))}
          {spacers ? <ColumnSpacer width={spacers.start} side="start" /> : null}
          {columns.map((column, at) => (
            <Cell
              key={column.key}
              kind="data"
              data-adapttable-part={LOADING_CELL}
            >
              {line(loadingLineWidth(at))}
            </Cell>
          ))}
          {spacers ? <ColumnSpacer width={spacers.end} side="end" /> : null}
          {actions ? (
            <Cell kind="actions" data-adapttable-part={LOADING_CELL}>
              {line(loadingLineWidth(columns.length))}
            </Cell>
          ) : null}
        </Row>
      ))}
    </>
  );
}
