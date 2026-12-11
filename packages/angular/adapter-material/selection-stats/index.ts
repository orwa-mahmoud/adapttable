/**
 * Selection aggregates — `@adapttable/angular-material/selection-stats`.
 *
 * The figures share the status strip, so this fills the same slot.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { slotRender } from "@adapttable/angular/adapter";
import { STATUS_BAR } from "@adapttable/angular/adapter";
import { selectionStats as bindingSelectionStats } from "@adapttable/angular/features";
import { AdaptStatusBarLive } from "@adapttable/angular-material/status-bar";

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
