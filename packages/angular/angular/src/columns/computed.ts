/**
 * The Angular face of core's cached derived-column helper: a computed column
 * that sits in a `ColumnDef[]` beside hand-written Angular columns.
 */
import {
  computedColumn as neutralComputed,
  type ComputedColumnSpec,
  type SortableValue,
} from "@adapttable/core";

import type { ColumnDef } from "../columnDef";

/**
 * How a computed Angular column is declared.
 *
 * The neutral spec, with `column` carrying Angular column fields: a `cell`,
 * `headerCell` or `footer` renderer, `headerActions` and a declarative
 * `filter`. `accessor`, `sortValue`, `exportValue` and `formatValue` stay
 * derived, so text, sorting and export cannot disagree.
 *
 * @public
 */
export interface AngularComputedColumnSpec<TRow, TValue> extends Omit<
  ComputedColumnSpec<TRow, TValue>,
  "column" | "header"
> {
  /** Header text. Omit and the header is derived from `key`. */
  readonly header?: string;
  /** Anything else an Angular column can be. */
  readonly column?: Omit<
    ColumnDef<TRow>,
    "key" | "header" | "sortValue" | "exportValue" | "formatValue" | "accessor"
  >;
}

/**
 * Build a derived Angular column: computed once per row, cached until its
 * declared dependencies change, and consistent across text, sorting and
 * export.
 *
 * @param spec - The column's key, dependencies, value and display.
 * @returns The Angular column.
 *
 * @public
 */
export function computedColumn<TRow extends object, TValue = SortableValue>(
  spec: AngularComputedColumnSpec<TRow, TValue>
): ColumnDef<TRow> {
  // The neutral helper copies `spec.column` onto the column it returns and
  // adds only derived fields, so an Angular `column` in yields an Angular
  // column out. Only the declared type is widened on the way through.
  return neutralComputed<TRow, TValue>(spec) as ColumnDef<TRow>;
}
