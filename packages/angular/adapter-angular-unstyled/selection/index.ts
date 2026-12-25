/**
 * Row selection — `@adapttable/angular-unstyled/selection`.
 *
 * @packageDocumentation
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { withSelectionCheckbox } from "@adapttable/angular/adapter";
import {
  selection as bindingSelection,
  type SelectionFeatureOptions,
} from "@adapttable/angular/features";
import { AdaptSelectionCheckbox } from "@adapttable/angular-unstyled";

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
