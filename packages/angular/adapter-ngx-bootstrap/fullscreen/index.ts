// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Fullscreen control — `@adapttable/ngx-bootstrap/fullscreen`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import {
  coreFullscreen,
  slotRender,
  TOOLBAR_EXTRAS,
} from "@adapttable/angular/adapter";
import { AdaptFullscreenButton } from "@adapttable/ngx-bootstrap";

/**
 * A toolbar button that takes the table fullscreen, where the browser
 * allows it.
 *
 * @public
 */
export function fullscreen(): AdaptTableFeature {
  return extendFeature(coreFullscreen(), [
    slotRender(TOOLBAR_EXTRAS, () => AdaptFullscreenButton, {
      orderAs: "fullscreen",
    }),
  ]);
}
