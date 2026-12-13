/**
 * Collapsible column groups — `@adapttable/angular-material/column-groups`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { slotRender } from "@adapttable/angular/adapter";
import { COLUMN_GROUP_TOGGLE } from "@adapttable/angular/adapter";
import { collapsibleColumnGroups as bindingCollapsibleColumnGroups } from "@adapttable/angular/features";
import { AdaptColumnGroupToggle } from "@adapttable/angular-material";

export type { ColumnGroup, ColumnInput } from "@adapttable/angular";
export { columnGroups } from "@adapttable/angular/features";

/**
 * Let a column group collapse to one column, with a native button on its
 * header cell. Declare groups in `columns` —
 * `{ header: "Place", collapsedKey: "country", children: [...] }`.
 *
 * @returns The feature.
 *
 * @public
 */
export function collapsibleColumnGroups(): AdaptTableFeature {
  return extendFeature(bindingCollapsibleColumnGroups(), [
    slotRender(COLUMN_GROUP_TOGGLE, () => AdaptColumnGroupToggle),
  ]);
}
