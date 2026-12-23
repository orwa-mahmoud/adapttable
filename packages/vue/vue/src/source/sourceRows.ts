import type { TableSource } from "@adapttable/core";

/** Where a source keeps the rows it was given, before it pages or joins them. */
export const SOURCE_ROWS = Symbol("adapttable-source-rows");

/** A source that carries the host's own array, whose patch log names rekeys. */
export interface SourceRows<TRow> {
  readonly [SOURCE_ROWS]?: readonly TRow[];
}

/** The host's array behind a source, or the rows of a source that has none. */
export function sourceRows<TRow>(
  source: TableSource<TRow> & SourceRows<TRow>
): readonly TRow[] {
  return source[SOURCE_ROWS] ?? source.rows;
}
