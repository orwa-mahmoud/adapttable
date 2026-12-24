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
import GroupingPanel from "./grouping/GroupingPanel.vue";

/** The grouping panel with this kit's controls, and the group rows it makes. @public */
export const groupingPanel = (<TRow>(
  initialGroupBy?: string | readonly string[],
  extras?: GroupingExtras<TRow>
) => {
  return extendFeature(bindingGroupingPanel<TRow>(initialGroupBy, extras), [
    ...(grouping<TRow>([], extras).renders ?? []),
    slotRender(groupingPanelControlKey<TRow>(), (props) =>
      h(GroupingPanel<TRow>, { ...props })
    ),
  ]);
}) as typeof bindingGroupingPanel;
export type { GroupingPanelProps } from "@adapttable/vue";
export type {
  GroupingExtras,
  StaticGroupingExtras,
} from "@adapttable/vue/features";
