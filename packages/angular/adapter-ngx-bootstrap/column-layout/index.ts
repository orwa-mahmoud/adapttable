// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * The column-layout family — `@adapttable/ngx-bootstrap/column-layout`.
 *
 * `columnLayout()` applies the layout a table is given and draws no control;
 * `columnLayoutFamily()` is the controls that change one. Its own entry, so
 * a table that imports one member alone loads that member alone.
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { columnLayoutFamilyList } from "@adapttable/angular/adapter";
import { columnMenu } from "@adapttable/ngx-bootstrap/column-menu";
import { fitColumns } from "@adapttable/ngx-bootstrap/fit-columns";
import { resizableColumns } from "@adapttable/ngx-bootstrap/resizable-columns";

export { columnLayout } from "@adapttable/angular/features";

/**
 * All of column layout — the columns menu, resizing and fitting — with this
 * kit's controls, passed to `features` as one entry.
 *
 * @public
 */
export function columnLayoutFamily(): readonly AdaptTableFeature[] {
  return columnLayoutFamilyList({ columnMenu, resizableColumns, fitColumns });
}
