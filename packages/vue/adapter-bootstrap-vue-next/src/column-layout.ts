/**
 * Column layout — `@adapttable/bootstrap-vue-next/column-layout`.
 *
 * `columnLayout()` applies the layout a table is given and draws no control;
 * `columnLayoutFamily()` is the controls that change one. Its own entry, so a
 * table that imports one member alone loads that member alone.
 */
import type { StaticTableFeature } from "@adapttable/vue";
import { columnLayoutFamilyList } from "@adapttable/vue/adapter";

export { columnLayout } from "@adapttable/vue/features";

import { columnMenu } from "./column-menu";
import { fitColumns } from "./fit-columns";
import { resizableColumns } from "./resizable-columns";

/**
 * All of column layout — the columns menu, resizing and fitting — with this
 * kit's controls, passed to `features` as one entry.
 *
 * @public
 */
export function columnLayoutFamily(): readonly StaticTableFeature[] {
  return columnLayoutFamilyList({ columnMenu, resizableColumns, fitColumns });
}
