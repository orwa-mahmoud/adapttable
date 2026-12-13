/**
 * Cell content as the table paints it. A raw number is the one value React
 * would stringify bare, and a bare negative number reads backwards in a
 * right-to-left table, so it goes through core's number text first.
 */
import { numberCellText } from "@adapttable/core/binding";
import type { ReactNode } from "react";

/**
 * A cell's node with raw numbers turned into their painted text.
 *
 * @param node - What the column returned.
 * @returns The node, or the number's text.
 */
export function paintNode(node: ReactNode): ReactNode {
  return typeof node === "number" || typeof node === "bigint"
    ? numberCellText(node)
    : node;
}

/**
 * Summary cells with raw numbers turned into their painted text.
 *
 * @param cells - The summary row's cells.
 * @returns The same object when no cell is a raw number, otherwise a copy.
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
