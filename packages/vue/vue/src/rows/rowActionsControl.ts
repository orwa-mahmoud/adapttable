/** The channel a kit's table draws its row actions through. */
import type { Direction, RowActionsLayout } from "@adapttable/core";
import {
  type FeatureRender,
  featureSlotKey,
  type FeatureSlotKey,
  slotRender,
} from "@adapttable/core/binding";
import { type Component, h, type VNodeChild } from "vue";

import type { RowActionControl } from "../layout/modelChannels";
import type { DataTableClassNames } from "../tableAdapterContracts";

/** What a kit's row actions component takes. @public */
export interface RowActionsControlProps<TRow> {
  readonly controls: readonly RowActionControl<TRow>[];
  readonly layout?: RowActionsLayout;
  readonly label: string;
  readonly dir?: Direction;
  readonly classNames: DataTableClassNames;
}

const ROW_ACTIONS_CONTROL = /* @__PURE__ */ featureSlotKey<
  RowActionsControlProps<unknown>
>("row-actions-control", { single: true });

/**
 * The slot of a kit's row actions: a lightweight channel, so that only
 * `rowActions()` and `rowPinning()` bring the menu.
 *
 * @public
 */
export function rowActionsControlKey<TRow>(): FeatureSlotKey<
  RowActionsControlProps<TRow>
> {
  return ROW_ACTIONS_CONTROL;
}

/**
 * The feature fill that draws a row's actions with a kit's component.
 *
 * @param RowActions - Takes {@link RowActionsControlProps}.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function rowActionsDraw(
  RowActions: Component
): FeatureRender<never, VNodeChild> {
  return slotRender(ROW_ACTIONS_CONTROL, (props) => h(RowActions, props));
}
