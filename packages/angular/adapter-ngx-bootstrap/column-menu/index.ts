// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * The Columns menu — `@adapttable/ngx-bootstrap/column-menu`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import {
  COLUMN_HEADER_RENAME,
  COLUMN_MENU,
  type ColumnMenuOptions,
  slotRender,
} from "@adapttable/angular/adapter";
import { columnMenu as bindingColumnMenu } from "@adapttable/angular/features";
import { COLUMN_MENU_ENTRY } from "@adapttable/angular/toolbar";
import {
  AdaptColumnHeaderRename,
  AdaptColumnMenu,
} from "@adapttable/ngx-bootstrap";

/**
 * The Columns menu: show, hide, reorder, pin, rename and auto-size columns,
 * drawn with a native button and popover.
 *
 * @public
 */
export function columnMenu(options?: ColumnMenuOptions): AdaptTableFeature {
  return extendFeature(bindingColumnMenu(options), [
    COLUMN_MENU_ENTRY,
    slotRender(COLUMN_MENU, () => AdaptColumnMenu),
    slotRender(COLUMN_HEADER_RENAME, () => AdaptColumnHeaderRename),
  ]);
}
