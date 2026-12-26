// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Column selection — `@adapttable/ngx-bootstrap/column-selection`.
 *
 * @packageDocumentation
 */
import { type AdaptTableFeature, extendFeature } from "@adapttable/angular";
import { COLUMN_SELECT, slotRender } from "@adapttable/angular/adapter";
import { columnSelectionCheckbox as bindingColumnSelectionCheckbox } from "@adapttable/angular/features";
import { AdaptColumnSelectCheckbox } from "@adapttable/ngx-bootstrap";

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
