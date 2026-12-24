import {
  extendFeature,
  groupingPanelControlKey,
  slotRender,
} from "@adapttable/vue/adapter";
import {
  type GroupingExtras,
  groupingPanel as bindingGroupingPanel,
} from "@adapttable/vue/features";
import { h } from "vue";

import { grouping } from "./grouping";
import VuesticGroupingPanel from "./grouping/VuesticGroupingPanel.vue";
export type { GroupingPanelProps } from "@adapttable/vue";
export type { GroupingExtras } from "@adapttable/vue/features";
/** The grouping panel with this kit's controls, and the group rows it makes. @public */
export const groupingPanel = (<TRow>(
  initialGroupBy?: string | readonly string[],
  extras?: GroupingExtras<TRow>
) => {
  const ordinary = grouping<TRow>([], extras);
  return extendFeature(bindingGroupingPanel<TRow>(initialGroupBy, extras), [
    ...(ordinary.renders ?? []),
    slotRender(groupingPanelControlKey<TRow>(), (props) =>
      h(VuesticGroupingPanel<TRow>, { ...props })
    ),
  ]);
}) as typeof bindingGroupingPanel;
