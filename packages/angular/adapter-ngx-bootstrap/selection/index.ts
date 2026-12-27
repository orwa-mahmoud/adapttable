// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Row selection — `@adapttable/ngx-bootstrap/selection`.
 *
 * @packageDocumentation
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { withSelectionCheckbox } from "@adapttable/angular/adapter";
import {
  selection as bindingSelection,
  type SelectionFeatureOptions,
} from "@adapttable/angular/features";
import { AdaptSelectionCheckbox } from "@adapttable/ngx-bootstrap";

/**
 * Let rows be selected, with the selection the host holds or the table's own.
 *
 * @param options - The selected ids, how a row is identified, and who is told.
 * @returns The feature.
 *
 * @public
 */
export function selection<TRow = unknown>(
  options: SelectionFeatureOptions<TRow> = {}
): AdaptTableFeature {
  return withSelectionCheckbox(
    bindingSelection(options),
    AdaptSelectionCheckbox
  );
}
