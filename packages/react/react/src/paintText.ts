/**
 * Cell content as the table paints it. A raw number is the one value React
 * would stringify bare, and a bare negative number reads backwards in a
 * right-to-left table, so it goes through core's number text first.
 */

import { numberCellText, storedValue } from "@adapttable/core/binding";
import type { ReactNode } from "react";

/**
 * A cell's node with a raw negative number turned into its painted text.
 * Every other node, other numbers included, is handed back as it came, so a
 * kit that reads a value's type still sees a number.
 *
 * @param node - What the column returned.
 * @returns The node, or the negative number's text.
 */
export function paintNode(node: ReactNode): ReactNode {
  return (typeof node === "number" || typeof node === "bigint") && node < 0
    ? numberCellText(node)
    : node;
}

/**
 * What a column without its own `Cell` paints for a row. A column that names
 * only its key returns text, so its number is read from behind the accessor.
 *
 * @param column - The column.
 * @param row - The row.
 * @returns The cell's content.
 */
export function paintColumn<TRow>(
  column: { readonly accessor?: (row: TRow) => ReactNode },
  row: TRow
): ReactNode {
  const value = storedValue(column, row);
  return typeof value === "number" || typeof value === "bigint"
    ? numberCellText(value)
    : paintNode(column.accessor?.(row));
}

/**
 * Summary cells with raw negative numbers turned into their painted text.
 *
 * @param cells - The summary row's cells.
 * @returns The same object when no cell is a raw negative number, otherwise
 *   a copy.
 */
export function paintCells(
  cells: Partial<Record<string, ReactNode>> | undefined
): Partial<Record<string, ReactNode>> | undefined {
  if (!cells) return cells;
  let painted: Partial<Record<string, ReactNode>> | undefined;
  for (const [key, value] of Object.entries(cells)) {
    const next = paintNode(value);
    if (next !== value) {
      painted ??= { ...cells };
      painted[key] = next;
    }
  }
  return painted ?? cells;
}
