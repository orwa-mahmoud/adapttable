// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Keyboard cell grid — `@adapttable/ngx-bootstrap/cell-navigation`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { FILL_HANDLE, slotRender } from "@adapttable/angular/adapter";
import {
  cellNavigation as coreAngularCellNavigation,
  type CellNavigationOptions,
} from "@adapttable/angular/features";
import { AdaptFillHandle } from "@adapttable/ngx-bootstrap";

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
