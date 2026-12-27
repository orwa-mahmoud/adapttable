/**
 * The header over a group of columns, drawn once for every kit. It comes with
 * `columnGroups()` and `collapsibleColumnGroups()`, which plan the header rows
 * it stands in.
 */

import {
  columnGroupHeaderCaption,
  groupedHeaderCellStyle,
  groupedHeaderLabelStyle,
} from "@adapttable/core/binding";
import type { ReactNode } from "react";

import { FeatureSlot, slotRender } from "../features/providers";
import { COLUMN_GROUP_TOGGLE } from "../features/slotKeys";
import {
  COLUMN_GROUP_HEADER,
  type ColumnGroupHeaderProps,
} from "./columnGroupHeaderSlot";

function ColumnGroupHeader({
  cell,
  HeaderCell,
  paint,
  labels,
  onToggle,
  toggleClassName,
}: Readonly<ColumnGroupHeaderProps>): ReactNode {
  return (
    <HeaderCell
      kind="group"
      colSpan={cell.colSpan}
      rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
      data-adapttable-part="header-group-cell"
      style={paint(cell, groupedHeaderCellStyle)}
    >
      <span style={groupedHeaderLabelStyle()}>
        {onToggle ? (
          <FeatureSlot
            slot={COLUMN_GROUP_TOGGLE}
            props={{
              cell: cell.cell,
              labels,
              onToggle,
              className: toggleClassName,
            }}
          />
        ) : null}
        {columnGroupHeaderCaption(cell.cell)}
      </span>
    </HeaderCell>
  );
}

/** Shared by both column-group features. */
export const COLUMN_GROUP_HEADER_RENDER = /* @__PURE__ */ slotRender(
  COLUMN_GROUP_HEADER,
  (props) => <ColumnGroupHeader {...props} />
);
