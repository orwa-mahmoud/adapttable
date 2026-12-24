/** The grouping panel every kit composes, drawn with the kit's own panel. */
import { slotRender } from "@adapttable/core/binding";
import { type Component, h } from "vue";

import { groupingPanelControlKey } from "../specialized/contracts";
import { groupingPanel as bindingGroupingPanel } from "../specialized/groupingPanel";
import type { GroupingExtras } from "./grouping";
import { extendFeature, type TableFeature } from "./tableFeature";

/**
 * Build a kit's `groupingPanel()`: the panel with the kit's controls, and the
 * group rows it makes.
 *
 * @param grouping - The kit's own `grouping()` with these extras.
 * @param panel - The kit's panel.
 * @returns The feature factory a table composes.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitGroupingPanel(
  grouping: <TRow>(extras?: GroupingExtras<TRow>) => TableFeature<TRow>,
  panel: Component
): typeof bindingGroupingPanel {
  return (<TRow>(
    initialGroupBy?: string | readonly string[],
    extras?: GroupingExtras<TRow>
  ) =>
    extendFeature(bindingGroupingPanel<TRow>(initialGroupBy, extras), [
      ...(grouping<TRow>(extras).renders ?? []),
      slotRender(groupingPanelControlKey<TRow>(), (props) =>
        h(panel, { ...props })
      ),
    ])) as typeof bindingGroupingPanel;
}
