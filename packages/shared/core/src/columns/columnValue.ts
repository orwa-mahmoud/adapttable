/**
 * The value behind a column that names only its key. Such a column gets an
 * accessor that returns the text its cell paints; the value itself stays
 * readable next to it, so a file or a custom cell gets a number, not its text.
 */

/** Where a generated accessor keeps the reader of the value it paints. */
const VALUE = /* @__PURE__ */ Symbol.for("adapttable.columnValue");

interface Accessor<TRow, TValue> {
  (row: TRow): TValue;
  readonly [VALUE]?: (row: TRow) => unknown;
}

/** An accessor that returns `text(value)` and keeps `read` as its value. */
export function textAccessor<TRow, TText>(
  read: (row: TRow) => unknown,
  text: (value: unknown) => TText
): (row: TRow) => TText {
  return Object.assign((row: TRow) => text(read(row)), { [VALUE]: read });
}

/**
 * The value behind a column that names only its key, with its type kept.
 *
 * @param column - The column, its defaults filled.
 * @param row - The row.
 * @returns The value, or `undefined` for a column that declares its accessor.
 *
 * @public
 */
export function storedValue<TRow>(
  column: { readonly accessor?: (row: TRow) => unknown },
  row: TRow
): unknown {
  const accessor: Accessor<TRow, unknown> | undefined = column.accessor;
  return accessor?.[VALUE]?.(row);
}

/**
 * The value a custom cell receives: what the column's own accessor returns,
 * or, for a column that names only its key, the row's value there with its
 * type kept.
 *
 * @param column - The column, its defaults filled.
 * @param row - The row.
 * @returns The value, `undefined` without an accessor.
 *
 * @public
 */
export function columnValue<TRow, TValue>(
  column: { readonly accessor?: (row: TRow) => TValue },
  row: TRow
): TValue | undefined {
  const accessor: Accessor<TRow, TValue> | undefined = column.accessor;
  const read = accessor?.[VALUE];
  // The binding types a generated accessor by the column's declared value.
  return read ? (read(row) as TValue) : column.accessor?.(row);
}

/** A column, as far as leaving its cell empty goes. */
interface EmptyingColumn<TRow> {
  readonly accessor?: (row: TRow) => unknown;
}

/** The accessors of columns whose cells the host draws outside the column. */
const drawnOutside = /* @__PURE__ */ new WeakSet<object>();

/**
 * Say that the host draws these columns' cells itself, in a slot or a template
 * that is not on the column: an accessor that answers nothing then leaves no
 * cell empty.
 *
 * @param columns - The columns, as declared.
 *
 * @public
 */
export function cellsDrawnOutside(
  columns: readonly { readonly accessor?: object }[]
): void {
  for (const { accessor } of columns) if (accessor) drawnOutside.add(accessor);
}

/** Whether something else than the accessor draws the column's cells. */
function drawsItsCell(column: object, accessor: object): boolean {
  const { Cell, cell } = column as {
    readonly Cell?: unknown;
    readonly cell?: unknown;
  };
  return Boolean(Cell ?? cell) || drawnOutside.has(accessor);
}

/**
 * Whether what the host's own accessor answered leaves the cell empty. The
 * host says so for this row, whatever the row holds at the column's key, and
 * no text made from the column names the value. A column whose cell something
 * else draws is not empty. Neither is one with a generated accessor, which
 * answers `null` for a value that has no text of its own.
 *
 * @param column - The column.
 * @param shown - What its accessor answered.
 */
export function hidesValue<TRow>(
  column: EmptyingColumn<TRow>,
  shown: unknown
): boolean {
  if (shown !== undefined && shown !== null && shown !== "") return false;
  const accessor: Accessor<TRow, unknown> | undefined = column.accessor;
  if (!accessor || accessor[VALUE]) return false;
  return !drawsItsCell(column, accessor);
}

/**
 * {@link hidesValue} for a row nobody has asked the accessor about yet.
 *
 * @param column - The column.
 * @param row - The row.
 * @returns Whether the column leaves this row's cell empty.
 *
 * @public
 */
export function showsNothing<TRow>(
  column: { readonly accessor?: (row: TRow) => unknown },
  row: TRow
): boolean {
  return hidesValue(column, column.accessor?.(row));
}
