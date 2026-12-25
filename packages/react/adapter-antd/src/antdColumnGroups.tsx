/**
 * Column groups as antd's native nested columns. The code comes with
 * `columnGroups()` and `collapsibleColumnGroups()`.
 */
import {
  columnGroupHeaderCaption,
  type FeatureProviderProps,
  FeatureStateScope,
  groupedHeaderAlign,
  groupedHeaderChildRule,
  groupedHeaderLabelStyle,
  type HeaderGroupCell,
  isColumnGroupSummaryKey,
  type StaticTableFeature,
  type TableLabels,
} from "@adapttable/react/adapter";
import type { TableColumnsType } from "antd";
import type { ReactElement, ReactNode } from "react";

import {
  ANTD_COLUMN_GROUPS,
  type NestColumnGroups,
} from "./antdColumnGroupsKey";
import { OptionalColumnGroupToggle } from "./components/featureSlots";

/** Title for one antd group parent — label plus an optional collapse toggle. */
function groupTitle(
  cell: HeaderGroupCell,
  labels: Required<TableLabels>,
  onToggle?: (id: string) => void
): ReactElement {
  return (
    <span style={groupedHeaderLabelStyle()}>
      {onToggle ? (
        <OptionalColumnGroupToggle
          cell={cell}
          labels={labels}
          onToggle={onToggle}
        />
      ) : null}
      {columnGroupHeaderCaption(cell)}
    </span>
  );
}

/**
 * Walk one depth of the group rows into antd parent columns.
 * Gap cells flatten; labelled cells nest their next depth (or the leaves).
 */
function nestGroupLevel<TRow>(
  rows: HeaderGroupCell[][],
  leaves: TableColumnsType<TRow>,
  depth: number,
  start: number,
  end: number,
  titleFor: (cell: HeaderGroupCell) => ReactNode
): TableColumnsType<TRow> {
  if (depth >= rows.length) return leaves.slice(start, end);
  const row = rows[depth]!;
  const out: TableColumnsType<TRow> = [];
  let col = 0;
  for (const cell of row) {
    const cellStart = col;
    const cellEnd = col + cell.span;
    col = cellEnd;
    if (cellEnd <= start || cellStart >= end) continue;
    // Clamp to the parent's range. A deeper row merges adjacent unlabelled
    // cells across the boundaries above it — one gap can span several parents
    // — so descending on the cell's own range would hand every one of those
    // parents the whole span, and the leaves inside it would render once per
    // parent.
    const children = nestGroupLevel(
      rows,
      leaves,
      depth + 1,
      Math.max(cellStart, start),
      Math.min(cellEnd, end),
      titleFor
    );
    if (cell.label === null) {
      out.push(...children);
      continue;
    }
    // A collapsedRender / stub group has no child header to show — flatten
    // so antd rowspans the title like an ungrouped leaf.
    const first = children[0];
    if (
      first !== undefined &&
      children.every((child) =>
        isColumnGroupSummaryKey(String(child.key ?? ""))
      )
    ) {
      out.push({ ...first, title: titleFor(cell) });
      continue;
    }
    out.push({
      key: cell.key,
      title: titleFor(cell),
      children,
      onHeaderCell: () => ({
        "data-adapttable-part": "header-group-cell",
        style: {
          textAlign: groupedHeaderAlign(cell.align),
          ...groupedHeaderChildRule(
            "var(--ant-color-split, rgba(5, 5, 5, 0.06))"
          ),
        },
      }),
    });
  }
  return out;
}

/**
 * Fold contiguous same-`group` leaves into antd's NATIVE grouped columns.
 * The core group-row model owns the ordering rules (adjacency-based, a
 * reorder splits the group), so the antd column tree always mirrors the
 * shared group-row model: labelled cells become parent columns with
 * `children`, unlabelled gap cells leave their leaves at the top level.
 */
const nestColumnGroups: NestColumnGroups = (rows, leaves, labels, onToggle) =>
  nestGroupLevel(rows, leaves, 0, 0, leaves.length, (cell) =>
    groupTitle(cell, labels, onToggle)
  );

function ColumnGroupsProvider({
  children,
}: Readonly<FeatureProviderProps>): ReactNode {
  return (
    <FeatureStateScope stateKey={ANTD_COLUMN_GROUPS} value={nestColumnGroups}>
      {children}
    </FeatureStateScope>
  );
}

/** A column-group feature, drawn with antd's nested columns. */
export function withAntdColumnGroups(
  feature: StaticTableFeature
): StaticTableFeature {
  return { ...feature, provider: { Provider: ColumnGroupsProvider } };
}
