/** Placeholder rows under a header that stays while its rows load. */
import type { ComponentType, ReactElement, ReactNode } from "react";

import type { DesktopTableAssembly } from "../layout/desktopTableAssembly";
import { ColumnSpacer } from "../virtual/ColumnSpacer";
import type { KitDesktopCellProps, KitDesktopRowProps } from "./desktopTable";
import { loadingLineWidth } from "./loadingStatus";

/** The part names of the placeholder rows, as in a kit's own skeleton. */
const LOADING_ROW = "loading-row";
const LOADING_CELL = "loading-cell";

/** Placeholder rows in the table's columns, its rails left blank. */
export function LoadingRows<TRow>({
  Row,
  Cell,
  assembly: { model, header },
  count,
  line,
}: Readonly<{
  Row: ComponentType<KitDesktopRowProps>;
  Cell: ComponentType<KitDesktopCellProps>;
  assembly: DesktopTableAssembly<TRow>;
  /** How many rows to draw. */
  count: number;
  /** One cell's placeholder line, at a width of the cell's. */
  line: (width: string) => ReactNode;
}>): ReactElement {
  const { columns, columnSpacers: spacers, showActions } = model;
  const { expand, reorder, selection } = header.leading;
  const leading = [expand, reorder, selection].filter(Boolean).length;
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
          {showActions ? (
            <Cell kind="actions" data-adapttable-part={LOADING_CELL}>
              {line(loadingLineWidth(columns.length))}
            </Cell>
          ) : null}
        </Row>
      ))}
    </>
  );
}
