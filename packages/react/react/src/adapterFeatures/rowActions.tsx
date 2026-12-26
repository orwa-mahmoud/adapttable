import { type RowAction, type RowPinState } from "@adapttable/core";

import {
  extendFeature,
  type FeatureRender,
  slotRender,
} from "../features/providers";
import { rowActions as coreRowActions } from "../features/row-actions";
import { rowPinning as coreRowPinning } from "../features/row-pinning";
import {
  type RowTypedFactory,
  type StaticTableFeature,
  type TableFeature,
} from "../features/tableFeature";
import { ROW_ACTIONS, type RowActionsDraw } from "../kit/rowActionsRegion";
import type { RowMutationHandlers } from "../rows/rowMutations";

/**
 * The row actions factory after a kit supplies how they look.
 *
 * @public
 */
export type AdapterRowActionsFeature = RowTypedFactory<
  <TRow>(
    actions?: readonly RowAction<TRow>[],
    handlers?: RowMutationHandlers<TRow>
  ) => TableFeature<TRow>
>;

function drawsOf(RowActions: RowActionsDraw): readonly FeatureRender<never>[] {
  return [
    slotRender<RowActionsDraw>(ROW_ACTIONS, (props) => (
      <RowActions {...props} />
    )),
  ];
}

/**
 * Row actions drawn with a kit's own buttons and menu.
 *
 * @param RowActions - The kit's row actions, from `createRowActionButtons`.
 * @returns The kit's `rowActions`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterRowActionsFeature(
  RowActions: RowActionsDraw
): AdapterRowActionsFeature {
  const renders = drawsOf(RowActions);
  const rowActions = <TRow,>(
    actions?: readonly RowAction<TRow>[],
    handlers?: RowMutationHandlers<TRow>
  ): TableFeature<TRow> =>
    extendFeature(coreRowActions<TRow>(actions, handlers), renders);
  return rowActions as AdapterRowActionsFeature;
}

/**
 * Row pinning whose pin and unpin actions are drawn with a kit's own buttons
 * and menu.
 *
 * @param RowActions - The kit's row actions, from `createRowActionButtons`.
 * @returns The kit's `rowPinning`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterRowPinningFeature(
  RowActions: RowActionsDraw
): (options?: {
  pinnedRowIds?: RowPinState;
  onPinnedRowIdsChange?: (next: RowPinState) => void;
}) => StaticTableFeature {
  const renders = drawsOf(RowActions);
  return (options) => extendFeature(coreRowPinning(options), renders);
}
