/**
 * The selected rectangle, as a spreadsheet reads it.
 *
 * Excel, Google Sheets, Numbers and LibreOffice all put tab-separated text on
 * the clipboard and all parse it back, so TSV — not CSV, not JSON — is what
 * makes copy and paste work between a table and the thing people actually use.
 * A cell containing a tab or a newline is quoted the way those applications
 * quote it, which is RFC-4180's rule applied to a tab delimiter.
 *
 * Values come from the same resolution the exports use, so what lands in a
 * spreadsheet from a copy and from a downloaded file cannot disagree.
 */

import type { ColumnMetadata } from "../contracts/columns";
import { exportCellValue } from "../export/cellValue";
import { cellText } from "../export/csv";
import type { CellRange } from "./cellRange";
import type { GridCell } from "./gridFocus";
import { loadedRangeBounds } from "./loadedRange";

/**
 * What a copy needs to know: the rectangle, and the data under it.
 *
 * @public
 */
export interface ClipboardRangeOptions<TRow> {
  /** The selected rectangle, in absolute addresses. */
  range: CellRange;
  /** The rows the browser holds, in table order. */
  rows: readonly TRow[];
  /** The columns as rendered — a range's column indices address these. */
  columns: readonly ColumnMetadata<TRow>[];
  /** Where the rendered window starts in the dataset. Zero unless paged. */
  firstRowIndex?: number;
  /** Include a header row naming each column. Defaults to `false`. */
  headers?: boolean;
  /** Whether a merged cell covers an address. Such a cell is copied empty. */
  isCoveredCell?: (cell: GridCell) => boolean;
}

/** A tab or a newline inside a cell would end the field or the row. */
function escapeCell(text: string): string {
  return /[\t\n\r"]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * The selected rectangle as tab-separated text, ready for the clipboard.
 *
 * Rows outside what the browser holds are skipped rather than written blank: a
 * range can only cover loaded rows, and inventing empty ones would paste holes
 * into someone's spreadsheet.
 *
 * @typeParam TRow - The row type.
 * @param options - See {@link ClipboardRangeOptions}.
 * @returns TSV text; an empty string when the range covers nothing loaded.
 *
 * @public
 */
export function clipboardRangeText<TRow>(
  options: ClipboardRangeOptions<TRow>
): string {
  const {
    range,
    rows,
    columns,
    firstRowIndex = 0,
    headers = false,
    isCoveredCell,
  } = options;
  const bounds = loadedRangeBounds(
    range,
    rows.length,
    columns.length,
    firstRowIndex
  );
  if (bounds.fromCol > bounds.toCol) return "";
  const cols: ColumnMetadata<TRow>[] = [];
  for (let index = bounds.fromCol; index <= bounds.toCol; index++) {
    const column = columns[index];
    if (column !== undefined) cols.push(column);
  }
  if (cols.length === 0) return "";
  const lines: string[] = [];
  if (headers)
    lines.push(
      cols
        .map((column) =>
          escapeCell(
            typeof column.header === "string" ? column.header : column.key
          )
        )
        .join("\t")
    );
  for (let index = bounds.fromRow; index <= bounds.toRow; index++) {
    const row = rows[index];
    if (row === undefined) continue;
    lines.push(
      cols
        .map((column, at) =>
          isCoveredCell?.({
            row: index + firstRowIndex,
            col: bounds.fromCol + at,
          })
            ? ""
            : escapeCell(cellText(exportCellValue(row, column)))
        )
        .join("\t")
    );
  }
  return lines.join("\n");
}

/**
 * Write text to the clipboard, reporting whether it landed.
 *
 * The async Clipboard API is unavailable outside a secure context and can be
 * refused by permission, so this answers with a boolean rather than throwing:
 * a copy that silently did nothing is the thing worth avoiding, and the caller
 * needs to know in order to say so.
 *
 * @param text - What to write.
 * @returns Whether the clipboard accepted it.
 *
 * @public
 */
export async function writeClipboardText(text: string): Promise<boolean> {
  const clipboard = globalThis.navigator?.clipboard;
  if (!clipboard?.writeText) return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    // A refused permission is not an error to propagate — it is an answer.
    return false;
  }
}

/**
 * Read text from the clipboard, or `null` when the browser will not give it.
 *
 * Reading is the more restricted half: Safari and Firefox gate `readText`
 * behind a permission or refuse it outside a user gesture. `null` says "no
 * text", never "empty paste", so a caller can tell the difference and say so.
 *
 * @returns The clipboard's text, or `null` when it is unavailable.
 *
 * @public
 */
export async function readClipboardText(): Promise<string | null> {
  const clipboard = globalThis.navigator?.clipboard;
  if (!clipboard?.readText) return null;
  try {
    return await clipboard.readText();
  } catch {
    return null;
  }
}
