// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
/**
 * Batch editing — `@adapttable/ngx-bootstrap/batch-editing`.
 *
 * @packageDocumentation
 */
import {
  type AdaptTableFeature,
  type BatchEditHandler,
  extendFeature,
} from "@adapttable/angular";
import {
  BATCH_EDIT_BAR,
  EDITABLE_CELL,
  ROW_EDIT_ACTIONS,
  slotRender,
} from "@adapttable/angular/adapter";
import {
  batchEditing as coreAngularBatchEditing,
  type EditingOptions,
} from "@adapttable/angular/features";
import { AdaptEditableCell } from "@adapttable/ngx-bootstrap";
import { AdaptRowEditActions } from "@adapttable/ngx-bootstrap/editing";

import { AdaptBatchEditBar } from "./batchEditBar";

/**
 * Collect edits and save them in one batch.
 *
 * @param onBatchEdit - Called with every pending row at once.
 * @param extras - The editing options: validation, lifecycle observers and
 *   the dirty-edit observer.
 *
 * @public
 */
export function batchEditing<TRow>(
  onBatchEdit: BatchEditHandler<TRow>,
  extras: EditingOptions<TRow> = {}
): AdaptTableFeature {
  return extendFeature(coreAngularBatchEditing(onBatchEdit, extras), [
    slotRender(EDITABLE_CELL, () => AdaptEditableCell),
    slotRender(ROW_EDIT_ACTIONS, () => AdaptRowEditActions),
    slotRender(BATCH_EDIT_BAR, () => AdaptBatchEditBar),
  ]);
}

export { AdaptBatchEditBar } from "./batchEditBar";
