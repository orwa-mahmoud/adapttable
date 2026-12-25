// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Per-row actions — `@adapttable/ngx-bootstrap/row-actions`.
 *
 * @packageDocumentation
 */
import type { AdaptTableFeature, RowAction } from "@adapttable/angular";
import {
  rowActionsFeature,
  type RowActionsFeatureOptions,
} from "@adapttable/angular/adapter";
import {
  AdaptRowActions,
  ɵAdaptRowActionHint as AdaptRowActionHint,
} from "@adapttable/ngx-bootstrap";

export type { RowActionsFeatureOptions };

/**
 * A trailing actions column, and the same actions on each phone card. The
 * table never changes the data: each action is a callback to the host.
 *
 * @param actions - The row actions.
 * @param options - See {@link RowActionsFeatureOptions}.
 *
 * @public
 */
export function rowActions<TRow>(
  actions: readonly RowAction<TRow>[] = [],
  options: RowActionsFeatureOptions<TRow> = {}
): AdaptTableFeature {
  return rowActionsFeature(
    { buttons: AdaptRowActions, hint: AdaptRowActionHint },
    actions,
    options
  );
}
