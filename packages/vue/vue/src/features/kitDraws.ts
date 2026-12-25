/** The feature fills every kit makes: one of the table's slots, drawn with a component. */
import { type FeatureRender, slotRender } from "@adapttable/core/binding";
import { type Component, h, type VNodeChild } from "vue";

import {
  batchEditBarSlotKey,
  editableCellSlotKey,
  headerFilterSlotKey,
  rowEditActionsSlotKey,
} from "../layout/modelChannels";
import { rowReorderControlKey } from "../specialized/contracts";

/**
 * Draws a cell that can be edited with a kit's component.
 *
 * @param component - Takes the props of `useEditableCellModel`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function editableCellDraw(
  component: Component
): FeatureRender<never, VNodeChild> {
  return slotRender(editableCellSlotKey<unknown>(), (props) =>
    h(component, { ...props })
  );
}

/**
 * Draws a row's Save and Cancel with a kit's component.
 *
 * @param component - Takes `RowEditActionsProps`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function rowEditActionsDraw(
  component: Component
): FeatureRender<never, VNodeChild> {
  return slotRender(rowEditActionsSlotKey<unknown>(), (props) =>
    h(component, { ...props })
  );
}

/**
 * Draws the bar of a batch of edits with a kit's component.
 *
 * @param component - Takes `BatchEditBarProps`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function batchEditBarDraw(
  component: Component
): FeatureRender<never, VNodeChild> {
  return slotRender(batchEditBarSlotKey<unknown>(), (props) =>
    h(component, { ...props })
  );
}

/**
 * Draws a column header's filter with a kit's component.
 *
 * @param component - Takes `VueHeaderFilterControlProps`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function headerFilterDraw(
  component: Component
): FeatureRender<never, VNodeChild> {
  return slotRender(headerFilterSlotKey<unknown>(), (props) =>
    h(component, { ...props })
  );
}

/**
 * Draws a row's grip and move menu with a kit's component.
 *
 * @param component - Takes `RowReorderControlProps`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function rowReorderDraw(
  component: Component
): FeatureRender<never, VNodeChild> {
  return slotRender(rowReorderControlKey<unknown>(), (props) =>
    h(component, { ...props })
  );
}
