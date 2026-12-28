/**
 * The id a table's selection holds for a row: what `selection({ getId })`
 * gives it, or the row's key.
 *
 * @param options - The merged feature options.
 * @param rowKey - The table's row key.
 * @returns The function that names a row to the selection.
 */
export function selectionIdOf<TRow>(
  options: Readonly<Record<string, unknown>>,
  rowKey: (row: TRow) => string
): (row: TRow) => string {
  const getId = options.selectionGetId as ((row: TRow) => string) | undefined;
  return getId ?? rowKey;
}
