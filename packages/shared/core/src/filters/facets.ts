/**
 * Facet counts — what selecting a value WOULD give, which is the
 * filtered set with this facet's own filter removed (#281).
 */

import type { ExtraFilters } from "../contracts/columns";
import type { ChecklistValue, FacetMap } from "../contracts/query";
import { rowTest } from "../rows/rowTest";
import { collectChecklistValues } from "./checklistValues";
import type { FilterDef } from "./filterDefs";
import { listFilterValues } from "./filterFormModel";
import type { FilterTypeRegistry } from "./filterRegistry";

export type { FacetCounts, FacetMap } from "../contracts/query";

/**
 * Rows that still match after every filter except `key`. The count on
 * each remaining value is "how many rows you would keep if you picked
 * it", not "how many remain after you already picked it".
 *
 * @public
 */
export function rowsExcludingFilter<TRow>(
  rows: readonly TRow[],
  extra: ExtraFilters,
  key: string,
  filterFn: (row: TRow, extra: ExtraFilters) => boolean
): readonly TRow[] {
  const cleared: ExtraFilters = { ...extra, [key]: undefined };
  return rowsKept(rows, filterFn, cleared);
}

function rowsKept<TRow>(
  rows: readonly TRow[],
  filterFn: (row: TRow, extra: ExtraFilters) => boolean,
  extra: ExtraFilters
): readonly TRow[] {
  const test = rowTest(filterFn, extra);
  return test ? rows.filter(test) : rows;
}

/**
 * Facet counts for every `checklist` definition. Other types are
 * ignored — they do not show per-value counts.
 *
 * @public
 */
export function computeFilterFacets<TRow>(
  defs: readonly FilterDef<TRow>[],
  rows: readonly TRow[],
  extra: ExtraFilters,
  filterFn: (row: TRow, extra: ExtraFilters) => boolean,
  registry?: FilterTypeRegistry
): FacetMap {
  const out: Record<string, ChecklistValue[]> = {};
  // A checklist with no choice of its own clears nothing, so all of those
  // count the same rows.
  let shared: readonly TRow[] | undefined;
  for (const def of defs) {
    const widget = registry?.get(def.type)?.widget ?? def.type;
    if (widget !== "checklist") continue;
    let subset: readonly TRow[];
    if (extra[def.key] === undefined) {
      shared ??= rowsKept(rows, filterFn, extra);
      subset = shared;
    } else {
      subset = rowsExcludingFilter(rows, extra, def.key, filterFn);
    }
    out[def.key] = collectChecklistValues(
      def,
      subset,
      listFilterValues(extra[def.key])
    );
  }
  return out;
}
