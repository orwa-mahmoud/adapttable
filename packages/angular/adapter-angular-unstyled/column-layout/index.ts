/**
 * The column-layout family — `@adapttable/angular-unstyled/column-layout`.
 *
 * `columnLayout()` applies the layout a table is given and draws no control;
 * `columnLayoutFamily()` is the controls that change one. Its own entry, so
 * a table that imports one member alone loads that member alone.
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { columnLayoutFamilyList } from "@adapttable/angular/adapter";
import { columnMenu } from "@adapttable/angular-unstyled/column-menu";
import { fitColumns } from "@adapttable/angular-unstyled/fit-columns";
import { resizableColumns } from "@adapttable/angular-unstyled/resizable-columns";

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
