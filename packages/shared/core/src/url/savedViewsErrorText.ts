/**
 * What a saved-views menu says when a change to the views was not kept, or
 * the list did not load.
 *
 * The reason a store or the browser's storage gave is written for a
 * developer, so the reader is told in the table's own words instead.
 */
import { SAVED_VIEW_LABELS } from "../labelGroups/savedViewLabels";
import type { TableLabels } from "../types";

/**
 * The line a saved-views menu shows while the views carry an `error`.
 *
 * @param error - The `error` of the saved views.
 * @param labels - The table's labels.
 * @returns The localized line, or `undefined` while there is nothing to say.
 *
 * @public
 */
export function savedViewsErrorText(
  error: unknown,
  labels: Pick<TableLabels, "savedViewsError">
): string | undefined {
  if (error === undefined) return undefined;
  return labels.savedViewsError ?? SAVED_VIEW_LABELS.savedViewsError;
}
