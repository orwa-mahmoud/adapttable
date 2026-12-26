// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Rows pinned to the top or bottom — `@adapttable/ngx-bootstrap/row-pinning`.
 *
 * @packageDocumentation
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { withRowActionButtons } from "@adapttable/angular/adapter";
import {
  rowPinning as bindingRowPinning,
  type RowPinningFeatureOptions,
} from "@adapttable/angular/features";
import { AdaptRowActions } from "@adapttable/ngx-bootstrap";

export type { RowPinningFeatureOptions };

/**
 * Let rows be pinned to the top or bottom, from the actions column. A bare
 * `rowPinning()` keeps the lists itself and writes them to the URL as `rowPin`.
 *
 * @param options - The host's pin lists, and who is told of a change.
 * @returns The feature.
 *
 * @public
 */
export function rowPinning(
  options: RowPinningFeatureOptions = {}
): AdaptTableFeature {
  return withRowActionButtons(bindingRowPinning(options), AdaptRowActions);
}
