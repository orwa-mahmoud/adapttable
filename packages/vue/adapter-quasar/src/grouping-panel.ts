import { createKitGroupingPanel } from "@adapttable/vue/adapter";

import { grouping } from "./grouping";
import GroupingPanel from "./grouping/GroupingPanel.vue";

/** The grouping panel with this kit's controls, and the group rows it makes. @public */
export const groupingPanel = /* @__PURE__ */ createKitGroupingPanel(
  (extras) => grouping([], extras),
  GroupingPanel
);
export type { GroupingPanelProps } from "@adapttable/vue";
export type {
  GroupingExtras,
  StaticGroupingExtras,
} from "@adapttable/vue/features";
