import type { ColumnDef } from "../columnDef";
import type { TableChrome } from "./tableChromeContract";

/**
 * The columns the body draws, in order. Whatever addresses a cell by its
 * column's place (the grid, find, the range figures, the column window) reads
 * these. `columnLayout.visibleColumns` also holds the columns hidden for this
 * layout, which a file keeps.
 */
export function drawnColumns<TRow>(
  chrome: Pick<TableChrome<TRow>, "columns" | "columnLayout">
): readonly ColumnDef<TRow>[] {
  return chrome.columns ?? chrome.columnLayout.visibleColumns;
}
