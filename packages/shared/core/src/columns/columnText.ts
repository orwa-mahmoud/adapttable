/**
 * A column's cell as plain text.
 *
 * The engine and accessibility paths read values through format/export/sort
 * extractors, primitive accessors and the column data path. Renderer objects
 * are never stringified or rendered.
 */

import type { ColumnMetadata } from "../contracts/columns";
import { dateDayText } from "../export/dateText";
import { getPath } from "../utils/path";
import { hidesValue } from "./columnValue";

/** Primitives read as themselves; a date reads as the day a reader sees. */
function asText(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (value instanceof Date) return dateDayText(value);
  return undefined;
}

/**
 * The text for one cell — never `undefined`, so a caller never has to decide
 * what to say when a column declines to answer. A cell the column's own
 * accessor leaves empty, and nothing else draws, reads as empty.
 *
 * @public
 */
export function columnText<TRow>(
  column: ColumnMetadata<TRow>,
  row: TRow
): string {
  if (column.formatValue) return column.formatValue(row);

  const fromExport = column.exportValue?.(row);
  // Retain the existing projection/data read order before examining text.
  const candidates = [column.sortValue?.(row), getPath(row, column.key)];
  const exported = asText(fromExport);
  if (exported !== undefined) return exported;
  // Accessors may return renderer objects; only existing plain-text values qualify.
  const shown = column.accessor?.(row);
  const accessed = asText(shown);
  if (accessed !== undefined) return accessed;
  if (hidesValue(column, shown)) return "";
  for (const candidate of candidates) {
    const text = asText(candidate);
    if (text !== undefined) return text;
  }
  return "";
}
