/**
 * The search box — `@adapttable/ng-bootstrap/search`.
 *
 * @packageDocumentation
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { searchFeature } from "@adapttable/angular/adapter";
import { AdaptSearchField } from "@adapttable/ng-bootstrap";

/**
 * A search box in the toolbar over the columns that are `searchable`. The term
 * commits once typing pauses, or as focus leaves the box.
 *
 * ```ts
 * import { search } from "@adapttable/ng-bootstrap/search";
 *
 * readonly features = [search()];
 * ```
 *
 * @returns The feature.
 *
 * @public
 */
export function search(): AdaptTableFeature {
  return searchFeature(AdaptSearchField);
}
