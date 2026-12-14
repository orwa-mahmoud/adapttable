import {
  type AdaptTableFeature,
  type NestedTableFor,
  type Renderer,
  type RowDetailContext,
} from "@adapttable/angular";
import type { RowDetailOptions } from "@adapttable/core";
import { coreNestedTable, coreRowDetail } from "@adapttable/core/binding";

/**
 * Render a panel under an expanded row.
 *
 * @param renderRowDetail - An `ng-template` or standalone component, handed
 *   the row.
 * @param options - `defaultExpandedRowIds`: rows whose panel starts open.
 * @returns The feature.
 *
 * @public
 */
export function rowDetail<TRow>(
  renderRowDetail: Renderer<RowDetailContext<TRow>>,
  options?: RowDetailOptions
): AdaptTableFeature {
  return coreRowDetail(renderRowDetail, options);
}

/**
 * Render the kit's own table inside a row's detail panel.
 *
 * @param nested - The nested table for a row, or nothing for a row without.
 * @param options - `defaultExpandedRowIds`: rows whose panel starts open.
 * @returns The feature.
 *
 * @public
 */
export function nestedTable<TRow>(
  nested: NestedTableFor<TRow>,
  options?: RowDetailOptions
): AdaptTableFeature {
  return coreNestedTable(nested, options);
}
