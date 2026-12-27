/**
 * Row and column spanning — one cell list per row, every kit.
 *
 * A span is a rectangle. The origin cell carries `colSpan` / `rowSpan`; every
 * covered cell is omitted from that row's list so a kit just maps the list.
 * Column pins clip a span at the pin boundary (a pinned cell and a scrolling
 * cell cannot share one `<td>`). A column window clips the same way: a span
 * that starts off-screen continues on the first visible column it covers.
 *
 * Mobile cards ignore geometry — a card is a list of fields, not a grid.
 * Spans are derived from data, so there is nothing to put in the URL.
 */

import type { PinOffset } from "../columns/columnLayoutModel";
import type { ColumnMetadata } from "../contracts/columns";

export {
  bodyCellsHaveRowSpan,
  cellsForRow,
  rowSpanSignature,
} from "./rowPresentation";

/**
 * What {@link GetCellSpan} may return. Omitted sides default to 1.
 *
 * @public
 */
export interface CellSpanRequest {
  /** Columns this cell covers. */
  colSpan?: number;
  /** Rows this cell covers. */
  rowSpan?: number;
}

/**
 * Arguments {@link GetCellSpan} receives for one origin.
 *
 * @public
 */
export interface GetCellSpanArgs<TRow> {
  /** The row being measured. */
  row: TRow;
  /** The column being measured. */
  column: ColumnMetadata<TRow>;
  /** Dataset-relative row index (page offset included). */
  rowIndex: number;
  /** Index in the full visible column list. */
  columnIndex: number;
  /**
   * Rows in visual body order (pinned top, then scroll, then pinned
   * bottom). Walk this list for a consecutive merge so pinning a teammate
   * does not split one Team run into two cells.
   */
  sectionRows: readonly TRow[];
  /** Index of `row` in {@link GetCellSpanArgs.sectionRows}. */
  sectionRowIndex: number;
}

/**
 * Host callback that decides a cell's span.
 *
 * @public
 */
export type GetCellSpan<TRow> = (
  args: GetCellSpanArgs<TRow>
) => CellSpanRequest | undefined;

/**
 * How a spanned cell is painted. `"merged"` (the default) is the spreadsheet
 * look: centered content, one fill across the span. `"plain"` is geometry
 * only — same chrome as a 1×1 cell — so a host can draw a calendar bar
 * themselves.
 *
 * @public
 */
export type CellSpanAppearance = "merged" | "plain";

/**
 * `"2x1"` when this cell owns more than one slot; otherwise nothing.
 *
 * @public
 */
export function cellSpanMark(
  colSpan: number,
  rowSpan: number
): string | undefined {
  if (colSpan <= 1 && rowSpan <= 1) return undefined;
  return `${colSpan}x${rowSpan}`;
}

/**
 * One body cell a kit renders — covered cells never appear.
 *
 * @public
 */
export interface BodyCell<TRow> {
  /** The column being measured. */
  column: ColumnMetadata<TRow>;
  /** Index in the full visible column list — what focus addresses. */
  columnIndex: number;
  /** Columns this cell covers. */
  colSpan: number;
  /** Rows this cell covers. */
  rowSpan: number;
}

/**
 * True when the host asked for any span.
 *
 * @public
 */
export function spanningArmed<TRow>(
  columns: readonly ColumnMetadata<TRow>[],
  getCellSpan: GetCellSpan<TRow> | undefined
): boolean {
  if (getCellSpan) return true;
  return columns.some(
    (column) => column.colSpan !== undefined || column.rowSpan !== undefined
  );
}

function clampSpan(value: number | undefined, remaining: number): number {
  if (value === undefined || !Number.isFinite(value) || value < 1) return 1;
  return Math.min(Math.floor(value), Math.max(1, remaining));
}

function columnSpanOf<TRow>(
  column: ColumnMetadata<TRow>,
  row: TRow
): number | undefined {
  return typeof column.colSpan === "function"
    ? column.colSpan(row)
    : column.colSpan;
}

function rowSpanOf<TRow>(
  column: ColumnMetadata<TRow>,
  row: TRow
): number | undefined {
  return typeof column.rowSpan === "function"
    ? column.rowSpan(row)
    : column.rowSpan;
}

/** Resolve one origin's span, clamped to what is left of the grid. */
export function resolveCellSpan<TRow>(
  args: GetCellSpanArgs<TRow>,
  getCellSpan: GetCellSpan<TRow> | undefined,
  remainingCols: number,
  remainingRows: number
): { colSpan: number; rowSpan: number } {
  const asked = getCellSpan?.(args);
  return {
    colSpan: clampSpan(
      asked?.colSpan ?? columnSpanOf(args.column, args.row),
      remainingCols
    ),
    rowSpan: clampSpan(
      asked?.rowSpan ?? rowSpanOf(args.column, args.row),
      remainingRows
    ),
  };
}

/** Clip a column span so it does not cross a pin boundary. */
export function clipColSpanAtPin<TRow>(
  columns: readonly ColumnMetadata<TRow>[],
  start: number,
  colSpan: number,
  pinOffset?: (key: string) => PinOffset | undefined
): number {
  if (!pinOffset || colSpan <= 1) return colSpan;
  const startSide = pinOffset(columns[start]?.key ?? "")?.side;
  let span = 1;
  for (let offset = 1; offset < colSpan && start + offset < columns.length;) {
    const next = columns[start + offset];
    if (!next || pinOffset(next.key)?.side !== startSide) break;
    span += 1;
    offset += 1;
  }
  return span;
}

interface Origin {
  row: number;
  col: number;
  colSpan: number;
  rowSpan: number;
}

/**
 * Which origin fills each cell, row by row: cell `col` of row `row` sits at
 * `row * columns + col`. An origin fills its own cell too.
 */
type SpanGrid = (Origin | undefined)[];

/** Put an origin in every cell of its rectangle. */
function fill(grid: SpanGrid, origin: Origin, columnCount: number): void {
  const { row, col, colSpan, rowSpan } = origin;
  for (let rowOffset = 0; rowOffset < rowSpan; rowOffset += 1) {
    const start = (row + rowOffset) * columnCount + col;
    grid.fill(origin, start, start + colSpan);
  }
}

function firstWindowedColumn(
  origin: Origin,
  columns: readonly { key: string }[],
  windowKeys: ReadonlySet<string>
): number | undefined {
  for (let offset = 0; offset < origin.colSpan; offset += 1) {
    const column = columns[origin.col + offset];
    if (column && windowKeys.has(column.key)) return origin.col + offset;
  }
  return undefined;
}

function windowedColSpan(
  origin: Origin,
  startCol: number,
  columns: readonly { key: string }[],
  windowKeys: ReadonlySet<string>
): number {
  let span = 0;
  for (let col = startCol; col < origin.col + origin.colSpan; col += 1) {
    const column = columns[col];
    if (!column || !windowKeys.has(column.key)) break;
    span += 1;
  }
  return Math.max(1, span);
}

/** The rows and columns a span is measured on. */
interface SpanGridOptions<TRow> {
  rows: readonly TRow[];
  columns: readonly ColumnMetadata<TRow>[];
  getCellSpan?: GetCellSpan<TRow>;
  firstRowIndex?: number;
  pinOffset?: (key: string) => PinOffset | undefined;
}

function spanGrid<TRow>({
  rows,
  columns,
  getCellSpan,
  firstRowIndex = 0,
  pinOffset,
}: SpanGridOptions<TRow>): SpanGrid {
  const grid: SpanGrid = [];
  grid.length = rows.length * columns.length;
  const armed = spanningArmed(columns, getCellSpan);
  for (let localRow = 0; localRow < rows.length; localRow += 1) {
    const row = rows[localRow]!;
    for (let col = 0; col < columns.length; col += 1) {
      if (grid[localRow * columns.length + col]) continue;
      const span = armed
        ? resolveCellSpan(
            {
              row,
              column: columns[col]!,
              rowIndex: firstRowIndex + localRow,
              columnIndex: col,
              sectionRows: rows,
              sectionRowIndex: localRow,
            },
            getCellSpan,
            columns.length - col,
            rows.length - localRow
          )
        : { colSpan: 1, rowSpan: 1 };
      const origin = {
        row: localRow,
        col,
        colSpan: clipColSpanAtPin(columns, col, span.colSpan, pinOffset),
        rowSpan: span.rowSpan,
      };
      fill(grid, origin, columns.length);
    }
  }
  return grid;
}

function windowedOriginCell<TRow>(
  origin: Origin,
  columns: readonly ColumnMetadata<TRow>[],
  windowKeys: ReadonlySet<string> | undefined
): BodyCell<TRow> | undefined {
  const startCol = windowKeys
    ? firstWindowedColumn(origin, columns, windowKeys)
    : origin.col;
  if (startCol === undefined) return undefined;
  return {
    column: columns[startCol]!,
    columnIndex: startCol,
    colSpan: windowKeys
      ? windowedColSpan(origin, startCol, columns, windowKeys)
      : origin.colSpan,
    rowSpan: origin.rowSpan,
  };
}

/** Row-span whose origin sits outside this section (or off the window). */
function rowSpanContinuation<TRow>(
  cover: Origin,
  localRow: number,
  col: number,
  columns: readonly ColumnMetadata<TRow>[],
  windowKeys: ReadonlySet<string> | undefined
): BodyCell<TRow> | undefined {
  if (!windowKeys || cover.row === localRow) return undefined;
  if (firstWindowedColumn(cover, columns, windowKeys) !== col) return undefined;
  if (windowKeys.has(columns[cover.col]?.key ?? "")) return undefined;
  return {
    column: columns[col]!,
    columnIndex: col,
    colSpan: windowedColSpan(cover, col, columns, windowKeys),
    rowSpan: cover.rowSpan - (localRow - cover.row),
  };
}

/** Whether `origin` starts at this cell rather than covering it. */
function startsAt(origin: Origin, row: number, col: number): boolean {
  return origin.row === row && origin.col === col;
}

function emitRowCells<TRow>(
  localRow: number,
  columns: readonly ColumnMetadata<TRow>[],
  grid: SpanGrid,
  windowKeys: ReadonlySet<string> | undefined
): BodyCell<TRow>[] {
  const cells: BodyCell<TRow>[] = [];
  for (let col = 0; col < columns.length; col += 1) {
    const origin = grid[localRow * columns.length + col]!;
    const cell = startsAt(origin, localRow, col)
      ? windowedOriginCell(origin, columns, windowKeys)
      : rowSpanContinuation(origin, localRow, col, columns, windowKeys);
    if (cell) cells.push(cell);
  }
  return cells;
}

/**
 * Per-row body cells for the visual body (pinned top, scroll, then pinned
 * bottom). A consecutive merge walks that whole list so pinning a teammate
 * does not split one Team run. HTML `rowSpan` still needs those rows in
 * one tbody.
 *
 * @public
 */
export function buildBodyCells<TRow>(options: {
  rows: readonly TRow[];
  columns: readonly ColumnMetadata<TRow>[];
  getRowId: (row: TRow) => string;
  getCellSpan?: GetCellSpan<TRow>;
  firstRowIndex?: number;
  pinOffset?: (key: string) => PinOffset | undefined;
  windowKeys?: ReadonlySet<string>;
}): ReadonlyMap<string, readonly BodyCell<TRow>[]> {
  const { rows, columns, getRowId, getCellSpan, pinOffset, windowKeys } =
    options;
  const result = new Map<string, BodyCell<TRow>[]>();
  if (columns.length === 0) {
    for (const row of rows) result.set(getRowId(row), []);
    return result;
  }
  const grid = spanGrid({
    rows,
    columns,
    getCellSpan,
    firstRowIndex: options.firstRowIndex ?? 0,
    pinOffset,
  });
  for (let localRow = 0; localRow < rows.length; localRow += 1) {
    result.set(
      getRowId(rows[localRow]!),
      emitRowCells(localRow, columns, grid, windowKeys)
    );
  }
  return result;
}

/**
 * Addresses (`row:col`, dataset-relative) covered by a span, not origins.
 *
 * @public
 */
export function coveredAddressSet<TRow>(options: {
  rows: readonly TRow[];
  columns: readonly ColumnMetadata<TRow>[];
  getCellSpan?: GetCellSpan<TRow>;
  firstRowIndex?: number;
  pinOffset?: (key: string) => PinOffset | undefined;
}): ReadonlySet<string> {
  const { rows, columns, firstRowIndex = 0 } = options;
  const covers = coveredCellTest(options);
  const covered = new Set<string>();
  rows.forEach((_, localRow) => {
    const row = firstRowIndex + localRow;
    columns.forEach((_column, col) => {
      if (covers(row, col)) covered.add(`${row}:${col}`);
    });
  });
  return covered;
}

/**
 * Whether a span covers the cell at a dataset-relative row and a column
 * index. The spans are measured at the first question, so a grid nobody
 * walks measures none.
 */
export function coveredCellTest<TRow>(
  options: SpanGridOptions<TRow>
): (row: number, col: number) => boolean {
  const { columns, getCellSpan, firstRowIndex = 0 } = options;
  if (!spanningArmed(columns, getCellSpan)) return () => false;
  let grid: SpanGrid | undefined;
  return (row, col) => {
    if (col < 0 || col >= columns.length) return false;
    grid ??= spanGrid(options);
    const localRow = row - firstRowIndex;
    const origin = grid[localRow * columns.length + col];
    return origin !== undefined && !startsAt(origin, localRow, col);
  };
}
