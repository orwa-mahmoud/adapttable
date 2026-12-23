/**
 * The value behind a column that names only its key. Such a column gets an
 * accessor that returns the text its cell paints; the value itself stays
 * readable next to it, so a file or a custom cell gets a number, not its text.
 */

/** Where a generated accessor keeps the reader of the value it paints. */
const VALUE = Symbol.for("adapttable.columnValue");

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
