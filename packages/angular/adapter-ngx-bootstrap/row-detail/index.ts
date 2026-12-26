// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Row detail and nested tables — `@adapttable/ngx-bootstrap/row-detail`.
 *
 * @packageDocumentation
 */
import {
  type AdaptTableFeature,
  extendFeature,
  type NestedTableFor,
  type Renderer,
  type RowDetailContext,
} from "@adapttable/angular";
import { EXPAND_TOGGLE, slotRender } from "@adapttable/angular/adapter";
import {
  nestedTable as bindingNestedTable,
  rowDetail as bindingRowDetail,
  type RowDetailFeatureOptions,
} from "@adapttable/angular/features";
import { AdaptExpandToggle } from "@adapttable/ngx-bootstrap";

export type {
  NestedTable,
  NestedTableContext,
  NestedTableDefaults,
  NestedTableFor,
  RowDetailContext,
} from "@adapttable/angular";
export type { RowDetailFeatureOptions } from "@adapttable/angular/features";

const EXPAND = [slotRender(EXPAND_TOGGLE, () => AdaptExpandToggle)];

/**
 * Render a panel under an expanded row, opened with a native chevron in the
 * row's leading cell on desktop and on each phone card.
 *
 * ```ts
 * features: [rowDetail(detailTemplate)]
 * ```
 *
 * @param renderRowDetail - An `ng-template` or standalone component, handed
 *   the row.
 * @param options - The rows that start open, or the open rows a host holds.
 * @returns The feature.
 *
 * @public
 */
export function rowDetail<TRow>(
  renderRowDetail: Renderer<RowDetailContext<TRow>>,
  options?: RowDetailFeatureOptions
): AdaptTableFeature {
  return extendFeature(bindingRowDetail(renderRowDetail, options), EXPAND);
}

/**
 * Render this kit's own table inside a row's detail panel, in a region named
 * for assistive technology.
 *
 * @param nested - The nested table for a row, or nothing for a row without.
 * @param options - The rows that start open, or the open rows a host holds.
 * @returns The feature.
 *
 * @public
 */
export function nestedTable<TRow>(
  nested: NestedTableFor<TRow>,
  options?: RowDetailFeatureOptions
): AdaptTableFeature {
  return extendFeature(bindingNestedTable(nested, options), EXPAND);
}
