/**
 * Fullscreen control — `@adapttable/angular-aria/fullscreen`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { slotRender } from "@adapttable/angular/adapter";
import { coreFullscreen, TOOLBAR_EXTRAS } from "@adapttable/angular/adapter";
import { AdaptFullscreenButton } from "@adapttable/angular-aria";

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
