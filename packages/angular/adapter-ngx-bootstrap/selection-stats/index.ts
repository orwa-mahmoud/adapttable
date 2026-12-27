// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Selection aggregates — `@adapttable/ngx-bootstrap/selection-stats`.
 *
 * The figures share the status strip, so this fills the same slot.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { slotRender, STATUS_BAR } from "@adapttable/angular/adapter";
import { selectionStats as bindingSelectionStats } from "@adapttable/angular/features";
import { AdaptStatusBarLive } from "@adapttable/ngx-bootstrap/status-bar";

/**
 * Aggregate figures for a multi-cell selection, shown in the status strip.
 *
 * @returns The feature.
 *
 * @public
 */
export function selectionStats(): AdaptTableFeature {
  return extendFeature(bindingSelectionStats(), [
    slotRender(STATUS_BAR, () => AdaptStatusBarLive),
  ]);
}
