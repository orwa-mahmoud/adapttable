// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * The command palette — `@adapttable/ngx-bootstrap/command-palette`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import {
  COMMAND_PALETTE_LIVE,
  slotRender,
  TOOLBAR_EXTRAS,
  withCommandPaletteView,
} from "@adapttable/angular/adapter";
import {
  commandPalette as bindingCommandPalette,
  type CommandPaletteOptions,
} from "@adapttable/angular/features";

import { AdaptCommandPaletteButton, AdaptCommandPaletteLive } from "./palette";

export { AdaptCommandPaletteButton, AdaptCommandPaletteLive };

/**
 * The command palette, with a native dialog, search box and rows.
 *
 * `button: true` also draws a control among the toolbar's view controls.
 *
 * @param options - `true`, or `CommandPaletteOptions`. `button` draws
 *   the toolbar control. Off by default.
 * @returns The feature.
 *
 * @public
 */
export function commandPalette(
  options: boolean | CommandPaletteOptions = true
): AdaptTableFeature {
  const config = typeof options === "object" ? options : undefined;
  return extendFeature(withCommandPaletteView(bindingCommandPalette(options)), [
    slotRender(COMMAND_PALETTE_LIVE, () => AdaptCommandPaletteLive),
    ...(config?.button === true
      ? [
          slotRender(TOOLBAR_EXTRAS, () => AdaptCommandPaletteButton, {
            orderAs: "command-palette",
          }),
        ]
      : []),
  ]);
}
