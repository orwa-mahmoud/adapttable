/**
 * Column selection — `@adapttable/angular-material/column-selection`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { slotRender } from "@adapttable/angular/adapter";
import { COLUMN_SELECT } from "@adapttable/angular/adapter";
import { columnSelectionCheckbox as bindingColumnSelectionCheckbox } from "@adapttable/angular/features";
import { AdaptColumnSelectCheckbox } from "@adapttable/angular-material";

/**
 * A native checkbox in each column header that selects the whole column —
 * the selection Ctrl/Cmd+click on a header makes, reachable by touch and by
 * a screen reader. Needs the keyboard grid (`cellNavigation()`).
 *
 * @returns The feature.
 *
 * @public
 */
export function columnSelectionCheckbox(): AdaptTableFeature {
  return extendFeature(bindingColumnSelectionCheckbox(), [
    slotRender(COLUMN_SELECT, () => AdaptColumnSelectCheckbox),
  ]);
}
