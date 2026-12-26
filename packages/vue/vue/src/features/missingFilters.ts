/** What a table without a filters feature was given for its filters. */
import { missingFeature } from "@adapttable/core/binding";

import type { ColumnDef } from "../columnDef";
import type { ResolvedTableOptions } from "../shell/shellContract";
import { partsOf } from "../shell/tableParts";

/**
 * The notice for filters that no feature applies.
 *
 * @param options - The table's options, its features' included.
 * @param columns - The table's columns.
 */
export function missingFilters<TRow>(
  options: ResolvedTableOptions<TRow>,
  columns: readonly ColumnDef<TRow>[]
): readonly string[] {
  if (options.filterEngine && !partsOf(options).filterTier)
    return [
      "a feature sets `filterEngine` and brings no code to filter with. Compose `filters()` or `headerFilters()` from the kit, or extend one of them.",
    ];
  if (options.filterEngine) return [];
  return missingFeature({
    feature: "filters",
    entry: "/filters",
    uses: {
      // An aggregated column's filter also says which operations suit it.
      filter: columns.some((column) => column.filter && !column.aggregatable),
      filterTypes: options.filterTypes,
    },
  });
}
