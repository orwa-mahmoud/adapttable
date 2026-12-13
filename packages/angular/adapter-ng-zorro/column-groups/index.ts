/**
 * Collapsible column groups — `@adapttable/ng-zorro/column-groups`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { slotRender } from "@adapttable/angular/adapter";
import { COLUMN_GROUP_TOGGLE } from "@adapttable/angular/adapter";
import { collapsibleColumnGroups as bindingCollapsibleColumnGroups } from "@adapttable/angular/features";
import { AdaptColumnGroupToggle } from "@adapttable/ng-zorro";

export type { ColumnGroup, ColumnInput } from "@adapttable/angular";
export { columnGroups } from "@adapttable/angular/features";

/**
 * Let a column group collapse to one column, with a NG-ZORRO button on its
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
