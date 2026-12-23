// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * The context menu — `@adapttable/ngx-bootstrap/context-menu`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import {
  CONTEXT_MENU_LIVE,
  slotRender,
  withContextMenuView,
} from "@adapttable/angular/adapter";
import {
  contextMenu as bindingContextMenu,
  type ContextMenuOptions,
} from "@adapttable/angular/features";

import { AdaptContextMenuLive } from "./menu";

export {
  AdaptContextMenuItem,
  AdaptContextMenuLive,
  AdaptContextMenuSeparator,
  AdaptContextMenuSurface,
} from "./menu";

/**
 * Right-click menus on cells, rows and headers, with a native menu.
 *
 * @param options - `true`, or `ContextMenuOptions`. `items` appends the
 *   host's own entries behind a divider.
 * @returns The feature.
 *
 * @public
 */
export function contextMenu<TRow>(
  options: boolean | ContextMenuOptions<TRow> = true
): AdaptTableFeature {
  return extendFeature(withContextMenuView(bindingContextMenu(options)), [
    slotRender(CONTEXT_MENU_LIVE, () => AdaptContextMenuLive),
  ]);
}
