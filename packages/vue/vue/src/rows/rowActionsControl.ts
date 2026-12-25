/** The channel a kit's table draws its row actions through. */
import type { Direction, RowActionsLayout } from "@adapttable/core";
import {
  devWarn,
  type FeatureRender,
  type FeatureSlotKey,
  featureSlotKey,
  missingFeature,
  PIN_BOTTOM_ACTION_KEY,
  PIN_TOP_ACTION_KEY,
  type SlotFill,
  slotRender,
  UNPIN_ROW_ACTION_KEY,
} from "@adapttable/core/binding";
import { type Component, h, type VNodeChild } from "vue";

import { renderFeatureSlot } from "../features/tableFeature";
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
 * Each kit component's drawing, one for every feature that carries it: rows
 * read it, and a feature written inline would hand them a new one on each
 * render of the host.
 */
const DRAWS = /* @__PURE__ */ new WeakMap<
  Component,
  (props: RowActionsControlProps<unknown>) => VNodeChild
>();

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
  let draw = DRAWS.get(RowActions);
  if (!draw) {
    draw = (props) => h(RowActions, props);
    DRAWS.set(RowActions, draw);
  }
  return slotRender(ROW_ACTIONS_CONTROL, draw);
}

const PINS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  PIN_TOP_ACTION_KEY,
  PIN_BOTTOM_ACTION_KEY,
  UNPIN_ROW_ACTION_KEY,
]);

/** The notice for actions no kit feature draws, naming the one that would. */
function missingRowActions(
  fills: ReadonlyMap<string, readonly SlotFill<VNodeChild>[]>,
  controls: readonly { readonly key: string }[]
): readonly string[] {
  const undrawn = !fills.has(ROW_ACTIONS_CONTROL.id);
  return controls.every((control) => PINS.has(control.key))
    ? missingFeature({
        feature: "rowPinning",
        entry: "/row-pinning",
        uses: { "the row pins": undrawn },
      })
    : missingFeature({
        feature: "rowActions",
        entry: "/row-actions",
        uses: { "the row actions": undrawn },
      });
}

/** The row actions the table's features draw, or a notice where none does. */
export function drawRowActions<TRow>(
  fills: ReadonlyMap<string, readonly SlotFill<VNodeChild>[]>,
  props: RowActionsControlProps<TRow>
): VNodeChild {
  devWarn(() => missingRowActions(fills, props.controls));
  return renderFeatureSlot(rowActionsControlKey<TRow>(), fills, props);
}
