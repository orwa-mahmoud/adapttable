import { createKitGroupingPanel } from "@adapttable/vue/adapter";

import { grouping } from "./grouping";
import VuesticGroupingPanel from "./grouping/VuesticGroupingPanel.vue";

/** The grouping panel with this kit's controls, and the group rows it makes. @public */
export const groupingPanel = /* @__PURE__ */ createKitGroupingPanel(
  (extras) => grouping([], extras),
  VuesticGroupingPanel
);
export type { GroupingPanelProps } from "@adapttable/vue";
export type { GroupingExtras } from "@adapttable/vue/features";
