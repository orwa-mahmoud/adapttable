/**
 * The header rows of a table whose columns sit in groups: group cells
 * spanning their columns, then the columns. The column-group features bring
 * it, so a table with one plain header row never loads it.
 */
import {
  COLUMN_GROUP_TOGGLE,
  columnGroupHeaderCaption,
  type ColumnGroupToggleProps,
  groupedHeaderCellStyle,
  groupedHeaderLabelStyle,
  type HtmlGroupedHeaderCell,
} from "@adapttable/core/binding";

import type { Attrs } from "../attrContracts";
import type { ColumnDef } from "../columnDef";
import type { DataTable } from "../dataTable";

/**
 * A column's own header cell.
 *
 * @public
 */
export interface ColumnHeaderEntry<TRow> {
  readonly key: string;
  readonly rowSpan: number;
  /** The column the cell heads. */
  readonly column: ColumnDef<TRow>;
}

/**
 * A header cell over the columns of one group.
 *
 * @public
 */
export interface GroupHeaderEntry {
  readonly key: string;
  readonly rowSpan: number;
  readonly column?: undefined;
  readonly colSpan: number;
  readonly attrs: Attrs;
  /** The label's own style. */
  readonly labelAttrs: Attrs;
  readonly caption: string | null;
  /** The collapse control's props, when a kit draws one. */
  readonly toggle: ColumnGroupToggleProps | undefined;
}

/**
 * One cell of a header row.
 *
 * @public
 */
export type HeaderEntry<TRow> = ColumnHeaderEntry<TRow> | GroupHeaderEntry;

const LABEL_ATTRS: Attrs = { style: groupedHeaderLabelStyle() };

/**
 * The header rows of a planned header, outermost group first.
 *
 * @param plan - The header planner's rows.
 * @param columns - The columns on screen, which the plan counts.
 * @param table - The table: its labels, layout and slots.
 * @returns Every row's cells.
 *
 * @public
 */
export function groupedHeader<TRow>(
  plan: readonly (readonly HtmlGroupedHeaderCell[])[],
  columns: readonly ColumnDef<TRow>[],
  table: Pick<DataTable<TRow>, "hasSlot" | "labels" | "layout">
): readonly (readonly HeaderEntry<TRow>[])[] {
  const labels = table.labels();
  const onToggle = table.layout().toggleColumnGroup;
  const toggles = table.hasSlot(COLUMN_GROUP_TOGGLE);
  return plan.map((row) =>
    row.flatMap((cell): readonly HeaderEntry<TRow>[] => {
      const { key, rowSpan } = cell;
      if (cell.kind === "leaf") {
        const column = columns[cell.columnIndex];
        return column === undefined ? [] : [{ key, rowSpan, column }];
      }
      return [
        {
          key,
          rowSpan,
          colSpan: cell.colSpan,
          attrs: {
            style: groupedHeaderCellStyle(
              cell,
              "color-mix(in srgb, CanvasText 22%, transparent)"
            ),
          },
          labelAttrs: LABEL_ATTRS,
          caption: columnGroupHeaderCaption(cell.cell),
          toggle: toggles ? { cell: cell.cell, labels, onToggle } : undefined,
        },
      ];
    })
  );
}
