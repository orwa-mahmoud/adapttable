// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Actions that run against the selected rows — `@adapttable/ngx-bootstrap/bulk-actions`.
 *
 * @packageDocumentation
 */
import {
  type AdaptTableFeature,
  type BulkAction,
  extendFeature,
} from "@adapttable/angular";
import {
  BULK_BAR,
  coreBulkActions,
  slotRender,
  withSelectionCheckbox,
} from "@adapttable/angular/adapter";
import {
  AdaptBulkBar,
  AdaptSelectionCheckbox,
} from "@adapttable/ngx-bootstrap";

/**
 * Actions that run against the selected rows. Composing it makes the rows
 * selectable and shows the selection bar while any row is selected.
 *
 * @param actions - The bulk actions.
 *
 * @public
 */
export function bulkActions(actions: readonly BulkAction[]): AdaptTableFeature {
  return extendFeature(
    withSelectionCheckbox(coreBulkActions(actions), AdaptSelectionCheckbox),
    [slotRender(BULK_BAR, () => AdaptBulkBar)]
  );
}
