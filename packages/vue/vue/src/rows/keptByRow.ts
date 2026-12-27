import { isKeyable } from "../attrs";

/**
 * What a row is given, built once and kept while the row object and its
 * position are unchanged, so reading it again does not redraw the row.
 *
 * @param build - Builds the value for a row at an index.
 * @param identity - What else the value is built for, such as the row's id: a
 *   row whose identity changes in place is built again.
 * @returns The same value for the same row and index. A caller whose value
 *   does not depend on the position leaves the index out.
 */
export function keptByRow<TRow, TValue>(
  build: (row: TRow, index: number) => TValue,
  identity?: (row: TRow) => unknown
): (row: TRow, index?: number) => TValue {
  const kept = new WeakMap<
    object,
    {
      readonly index: number;
      readonly identity: unknown;
      readonly value: TValue;
    }
  >();
  return (row, index = 0) => {
    if (!isKeyable(row)) return build(row, index);
    let entry = kept.get(row);
    const id = identity?.(row);
    if (entry?.index !== index || entry.identity !== id) {
      entry = { index, identity: id, value: build(row, index) };
      kept.set(row, entry);
    }
    return entry.value;
  };
}
