import { createElement, type ReactNode } from "react";

import { findInTable as coreFindInTable } from "../features/find-in-table";
import {
  extendFeature,
  type FeatureRender,
  slotRender,
} from "../features/providers";
import {
  FIND_BAR,
  TOOLBAR_EXTRAS,
  type ToolbarEntrySlotProps,
} from "../features/slotKeys";
import type { StaticTableFeature } from "../features/tableFeature";
import type { FindBarProps } from "../find/FindBar";
import { useFindState } from "../find/findMarks";
import type { AdapterFeatureComponent } from "./component";

/**
 * Props a kit's toolbar Find control receives: the toolbar's own props, plus
 * the open action and whether the find bar is showing.
 *
 * @public
 */
export interface AdapterFindButtonProps extends ToolbarEntrySlotProps {
  /** Open the find bar. */
  readonly onOpenFind: () => void;
  /** Whether the find bar is showing, for `aria-expanded`. */
  readonly findOpen: boolean;
}

/**
 * Draw a kit's Find control among the toolbar's view controls, reading the
 * live find state. Renders nothing outside a table that composed find.
 *
 * @public
 */
export function findButtonRender(
  Button: AdapterFeatureComponent<AdapterFindButtonProps>
): FeatureRender<ToolbarEntrySlotProps> {
  function LiveFindButton(props: Readonly<ToolbarEntrySlotProps>): ReactNode {
    const find = useFindState();
    const openBar = find?.openBar;
    if (!find || !openBar) return null;
    return createElement(Button, {
      ...props,
      onOpenFind: openBar,
      findOpen: find.open,
    });
  }
  return slotRender(TOOLBAR_EXTRAS, (props) =>
    createElement(LiveFindButton, props)
  );
}

/**
 * Find in the table with a kit's own bar, and its toolbar control when the
 * table asks for one with `button: true`.
 *
 * @param FindBar - The kit's bar: the field, the count and the steps.
 * @param FindButton - The kit's toolbar control that opens the bar.
 * @returns The kit's `findInTable`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterFindInTableFeature(
  FindBar: AdapterFeatureComponent<FindBarProps>,
  FindButton: AdapterFeatureComponent<AdapterFindButtonProps>
): (options?: { readonly button?: boolean }) => StaticTableFeature {
  const bar = slotRender(FIND_BAR, (props) => createElement(FindBar, props));
  const button = findButtonRender(FindButton);
  return (options = {}) =>
    extendFeature(
      coreFindInTable(),
      options.button === true ? [bar, button] : [bar]
    );
}
