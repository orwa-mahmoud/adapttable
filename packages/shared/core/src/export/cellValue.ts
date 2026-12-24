/** Internal value resolution shared by exports, clipboard and selection stats. */

import { storedValue } from "../columns/columnValue";
import type { ColumnMetadata } from "../contracts/columns";
import { getPath } from "../utils/path";
import { defaultCsvValue } from "./csv";

/**
 * A column's own `exportValue` wins, because it exists precisely to say the
 * file should carry something other than the screen. Without one, the default
 * display-value resolution stands. Several choices are written as a list with
 * commas, which a paste reads back.
 */
export function exportCellValue<TRow>(
  row: TRow,
  column: ColumnMetadata<TRow>
): unknown {
  if (column.exportValue) return column.exportValue(row);
  const value = defaultCsvValue(row, column);
  if (value !== "" || showsNothing(row, column)) return value;
  const path = getPath(row, column.key);
  if (isTextList(path)) return path.join(", ");
  return path instanceof Date && !Number.isNaN(path.getTime()) ? path : value;
}

/**
 * Whether the host's own accessor answers with an empty text. The cell is empty
 * because the host says so, and the file does not name what it leaves out.
 */
function showsNothing<TRow>(row: TRow, column: ColumnMetadata<TRow>): boolean {
  return (
    storedValue(column, row) === undefined && column.accessor?.(row) === ""
  );
}

/** Several choices in one cell, as a multi-select editor stores them. */
function isTextList(value: unknown): value is readonly (string | number)[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string" || typeof item === "number")
  );
}
