/**
 * Named view snapshots — `@adapttable/angular-material/saved-views`.
 *
 * @packageDocumentation
 */
import {
  type AdaptTableFeature,
  extendFeature,
  type SavedViewsControllerOptions,
} from "@adapttable/angular";
import { SAVED_VIEWS, slotRender } from "@adapttable/angular/adapter";
import { savedViews as bindingSavedViews } from "@adapttable/angular/features";
import { SAVED_VIEWS_ENTRY } from "@adapttable/angular/toolbar";
import { AdaptSavedViewsMenu } from "@adapttable/angular-material";

export { AdaptSavedViewsPanel } from "@adapttable/angular-material";

/**
 * Named snapshots of the table's view — search, sort, filters, paging and
 * layout — from a toolbar menu. `AdaptSavedViewsPanel` is the card that
 * renames, reorders and deletes that same list.
 *
 * @param options - Where the views are kept: a storage key, and optionally
 *   a storage or a server store. The table supplies its URL backend.
 *
 * @public
 */
export function savedViews(
  options: SavedViewsControllerOptions
): AdaptTableFeature {
  return extendFeature(bindingSavedViews(options), [
    SAVED_VIEWS_ENTRY,
    slotRender(SAVED_VIEWS, () => AdaptSavedViewsMenu),
  ]);
}
