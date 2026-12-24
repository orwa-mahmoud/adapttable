/**
 * Row reorder feature factory for Angular.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  type RowReorderImplementation,
  withFeatureImplementation,
} from "@adapttable/angular";
import {
  type RowReorderHandler,
  type RowReorderOptions,
} from "@adapttable/core";
import {
  createRowReorderController,
  isRowMovePending,
  ROW_LABELS,
  rowReorderDropStyle,
  rowReorderRowAttributes,
  rowReorderRuntimeOptions,
} from "@adapttable/core/binding";

import { withFeatureModel } from "../featureModels";
import { rowReorderOver } from "../rows/rowReorderModel";
import type { RowReorderFeature } from "./rowReorderContracts";

/** The reorder state machine and its row helpers, filed by `rowReorder`. */
const ROW_REORDER_IMPLEMENTATION: RowReorderImplementation = {
  controller: createRowReorderController,
  runtimeOptions: rowReorderRuntimeOptions,
  rowAttributes: (state, rowId, localIndex) => {
    const marks = rowReorderRowAttributes(state, rowId, localIndex);
    // Only the lifted row and the row under it are painted.
    return marks["data-dragging"] === undefined &&
      marks["data-drop"] === undefined
      ? marks
      : { ...marks, style: rowReorderDropStyle(marks) };
  },
  isMovePending: isRowMovePending,
};

/**
 * Let rows be dragged, or moved with the keyboard, into a new order.
 *
 * ```ts
 * import { rowReorder } from "@adapttable/angular-unstyled/row-reorder";
 *
 * features: [rowReorder((from, to) => reorder(from, to))]
 * ```
 *
 * The table never writes to your rows: the handler is told what moved where
 * and the new order is yours to apply.
 *
 * @param onRowReorder - The host's write for a reorder.
 * @param options - Move policy and cross-boundary handlers.
 * @returns The feature.
 *
 * @public
 */
export function rowReorder<TRow>(
  onRowReorder: RowReorderHandler<TRow>,
  options?: RowReorderOptions<TRow>
): AdaptTableFeature {
  return withFeatureModel(
    withFeatureImplementation(
      {
        id: "row-reorder",
        labels: ROW_LABELS,
        onRowReorder,
        options,
      } satisfies RowReorderFeature<TRow>,
      FEATURE_IMPLEMENTATIONS.rowReorder,
      ROW_REORDER_IMPLEMENTATION
    ),
    "rowReorderModel",
    rowReorderOver
  );
}
