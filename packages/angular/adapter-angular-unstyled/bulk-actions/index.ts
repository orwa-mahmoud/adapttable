/**
 * Actions that run against the selected rows — `@adapttable/angular-unstyled/bulk-actions`.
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
} from "@adapttable/angular-unstyled";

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
