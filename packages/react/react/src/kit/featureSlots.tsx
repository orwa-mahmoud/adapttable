/**
 * A body cell's content, which a feature may replace. The cell computes its
 * display in its own render, so re-rendering a row for selection or
 * expansion leaves its data cells alone.
 */
"use no memo";

import { type ReactNode, useMemo } from "react";

import type { ColumnDef } from "../columnDef";
import { FeatureSlot, useFeatureSlotFilled } from "../features/providers";
import {
  EDITABLE_CELL,
  type EditableCellSlotProps,
} from "../features/slotKeys";
import { paintNode } from "../paintText";

/**
 * The cell's own display content.
 *
 * Called from the cell wrapper rather than the row, so the accessor sits in
 * that cell's memo scope: re-rendering a row for selection or expansion
 * leaves its data cells alone.
 *
 * @public
 */
export function cellDisplay<TRow>(
  column: ColumnDef<TRow>,
  row: TRow,
  rowIndex: number
): ReactNode {
  return column.Cell ? (
    <column.Cell row={row} rowIndex={rowIndex} />
  ) : (
    paintNode(column.accessor?.(row))
  );
}

/**
 * The cell's display, read again only for a new column object, a new row
 * object or another position. A live update or an edit replaces the row
 * object, so the new value shows at once; a selection, an expansion or a
 * keystroke changes none of the three and reads nothing.
 */
function useCellDisplay<TRow>(
  column: ColumnDef<TRow>,
  row: TRow,
  rowIndex: number
): ReactNode {
  return useMemo(
    () => cellDisplay(column, row, rowIndex),
    [column, row, rowIndex]
  );
}

/** The display-only cell keeps accessor evaluation in the cell's memo scope. */
export function CellValue<TRow>({
  column,
  row,
  rowIndex,
}: Readonly<Pick<EditableCellSlotProps<TRow>, "column" | "row" | "rowIndex">>) {
  return <>{useCellDisplay(column, row, rowIndex)}</>;
}

/**
 * A body cell's content: the cell's display, which a composed editing
 * feature replaces with its editable cell.
 *
 * @public
 */
export function CellContent<TRow>(
  props: Readonly<EditableCellSlotProps<TRow>>
): ReactNode {
  const editable = useFeatureSlotFilled(EDITABLE_CELL);
  // Computed here, not in the row: the accessor call belongs to this cell's
  // own memo scope, so re-rendering a row for selection or expansion leaves
  // its data cells alone.
  const own = useCellDisplay(props.column, props.row, props.rowIndex);
  const display = props.display ?? own;
  if (!editable) return <>{display}</>;
  return (
    <FeatureSlot
      slot={EDITABLE_CELL}
      props={{ ...props, display } as unknown as EditableCellSlotProps<unknown>}
      fallback={display}
    />
  );
}
