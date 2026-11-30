import type { ColumnMetadata } from "../contracts/columns";
import type { SortByOption } from "../types";

/**
 * Build sort-by select options from sortable columns. On mobile the card
 * layout has no clickable headers, so a "Sort by" select is the only sort
 * affordance — adapters fall back to these when the caller passes no explicit
 * `sortByOptions`.
 *
 * A column contributes an option when it is `sortable` and has a string label
 * (its `header`, else `mobileLabel`). Columns with non-string headers and no
 * `mobileLabel` are skipped — there's nothing to show in the select.
 *
 * @typeParam TRow - The row type.
 * @param columns - The columns to derive from (already layout-filtered).
 * @returns One option per labellable sortable column, in column order.
 *
 * @public
 */
export function deriveSortByOptions<TRow>(
  columns: readonly ColumnMetadata<TRow>[]
): SortByOption[] {
  const options: SortByOption[] = [];
  for (const column of columns) {
    if (!column.sortable) continue;
    let label: string | undefined;
    if (typeof column.header === "string") label = column.header;
    else if (typeof column.mobileLabel === "string") label = column.mobileLabel;
    if (label !== undefined) options.push({ value: column.key, label });
  }
  return options;
}

/**
 * The options the toolbar's sort select offers, or none when it is hidden.
 *
 * A host's `sortByOptions` always shows the select, on desktop too. Without
 * them, only the mobile card layout shows it, with the options its sortable
 * columns derive: the cards have no headers to click.
 *
 * @param override - The host's `sortByOptions`, if any.
 * @param isMobile - Whether the table draws its card layout.
 * @param derived - The options the columns derive ({@link deriveSortByOptions}).
 * @returns The select's options; empty when the select is hidden.
 *
 * @public
 */
export function toolbarSortOptions(
  override: readonly SortByOption[] | undefined,
  isMobile: boolean,
  derived: readonly SortByOption[]
): readonly SortByOption[] {
  if (override) return override;
  return isMobile ? derived : [];
}
