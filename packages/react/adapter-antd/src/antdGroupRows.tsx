/** The group rows of antd's desktop table, which its grouping features bring. */
import type { ColumnDef } from "@adapttable/react";
import {
  groupAggregateNode,
  type TableLabels,
} from "@adapttable/react/adapter";
import type { ReactNode } from "react";

import type { AntdGroupRows } from "./antdRowWindowSlot";
import type { BuildColumnsGrouping } from "./columns";
import { OptionalGroupHeaderRow } from "./components/featureSlots";
import {
  type AdaptTableGroupRow,
  buildGroupedDataSource,
  GroupSelectionCheckbox,
} from "./components/grouping";

/** Whether a group header should span every data column (no aggregates). */
function groupSpansAll(group: AdaptTableGroupRow): boolean {
  const cells = group.aggregateCells;
  if (!cells) return true;
  return Object.keys(cells).length === 0;
}

/** A group row's cell: spanning every column, or one column's total. */
function groupCell(
  base: Record<string, unknown>,
  columnKey: string,
  columnIndex: number,
  record: AdaptTableGroupRow,
  grouping: BuildColumnsGrouping
): Record<string, unknown> {
  if (groupSpansAll(record)) {
    if (columnIndex === 0) {
      return { ...base, colSpan: grouping.dataColumnCount };
    }
    return { ...base, colSpan: 0 };
  }
  // The first column shares its cell with the group's label, so its total
  // carries the part itself.
  if (columnIndex === 0 || record.aggregateCells?.[columnKey] === undefined) {
    return base;
  }
  return {
    ...base,
    "data-adapttable-part": "group-aggregate",
    "data-column": columnKey,
  };
}

/** Normalize optional aggregate content to a ReactNode (never bare `false`). */
function aggregateCellContent(value: ReactNode | undefined): ReactNode {
  if (value == null || value === false) return null;
  return value;
}

/** Render group-header cell content for a data column. */
function renderGroupDataCell<TRow>(
  column: ColumnDef<TRow>,
  columnIndex: number,
  record: AdaptTableGroupRow,
  grouping: BuildColumnsGrouping,
  labels: Required<TableLabels>
): ReactNode {
  let content: ReactNode = null;
  if (groupSpansAll(record)) {
    if (columnIndex === 0) {
      content = (
        <OptionalGroupHeaderRow
          group={record}
          labels={labels}
          onToggle={() => grouping.collapsed.toggle(record.key)}
          onShowMore={grouping.showMore}
        />
      );
    }
  } else if (columnIndex === 0) {
    content = (
      <OptionalGroupHeaderRow
        group={record}
        labels={labels}
        onToggle={() => grouping.collapsed.toggle(record.key)}
        onShowMore={grouping.showMore}
        columnKey={column.key}
        aggregate={
          groupAggregateNode(
            column,
            record.aggregateCells?.[column.key],
            record.aggregateOps
          ) as ReactNode
        }
      />
    );
  } else {
    content = aggregateCellContent(
      groupAggregateNode(
        column,
        record.aggregateCells?.[column.key],
        record.aggregateOps
      ) as ReactNode
    );
  }
  return content;
}

/** What antd's desktop table draws its groups with. */
export const ANTD_GROUP_ROWS: AntdGroupRows = {
  records: buildGroupedDataSource,
  cell: groupCell,
  content: renderGroupDataCell,
  select: (group, selection, labels) => (
    <GroupSelectionCheckbox
      group={group}
      selection={selection}
      labels={labels}
    />
  ),
};
