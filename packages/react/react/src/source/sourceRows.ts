/**
 * The array a source was built from. A source draws a page of it, so the
 * patches an app made to its rows are read from the array itself.
 */

import type { TableSource } from "@adapttable/core";

const builtFrom = /* @__PURE__ */ new WeakMap<object, readonly unknown[]>();

/** Name the array a source reads, and hand the source back. */
export function sourceOf<TSource extends object>(
  rows: readonly unknown[],
  source: TSource
): TSource {
  builtFrom.set(source, rows);
  return source;
}

/** The array a source reads; the rows it draws when it named none. */
export function sourceRowsOf<TRow>(source: TableSource<TRow>): readonly TRow[] {
  return (builtFrom.get(source) as readonly TRow[] | undefined) ?? source.rows;
}
