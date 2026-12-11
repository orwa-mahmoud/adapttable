/**
 * Keyboard cell grid — `@adapttable/angular-unstyled/cell-navigation`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { slotRender } from "@adapttable/angular/adapter";
import { FILL_HANDLE } from "@adapttable/angular/adapter";
import {
  cellNavigation as coreAngularCellNavigation,
  type CellNavigationOptions,
} from "@adapttable/angular/features";
import { AdaptFillHandle } from "@adapttable/angular-unstyled";

/**
 * A keyboard grid with a focused cell. Compose it to turn the grid on.
 *
 * @param options - Optional range, cut, paste and fill callbacks.
 *
 * @public
 */
export function cellNavigation(
  options: CellNavigationOptions = {}
): AdaptTableFeature {
  return extendFeature(coreAngularCellNavigation(options), [
    slotRender(FILL_HANDLE, () => AdaptFillHandle),
  ]);
}
