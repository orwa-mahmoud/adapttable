// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Row windowing — `@adapttable/ngx-bootstrap/virtualize`.
 *
 * @packageDocumentation
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import {
  virtualize as coreAngularVirtualize,
  type VirtualizeOptions,
} from "@adapttable/angular/virtualize";

/**
 * Render only the rows in view. Compose with `paginationMode="infinite"`
 * (or a grouped page): a flat paged table already bounds what is
 * rendered, so the window stays off.
 *
 * @param options - Master switch or the windowing knobs.
 *
 * @public
 */
export function virtualize(
  options: VirtualizeOptions = true
): AdaptTableFeature {
  return coreAngularVirtualize(options);
}
