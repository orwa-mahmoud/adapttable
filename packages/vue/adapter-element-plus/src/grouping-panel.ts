import { createKitGroupingPanel } from "@adapttable/vue/adapter";

import { grouping } from "./grouping";
import ElementGroupingPanel from "./grouping/ElementGroupingPanel.vue";

/** The grouping panel with this kit's controls, and the group rows it makes. @public */
export const groupingPanel = /* @__PURE__ */ createKitGroupingPanel(
  (extras) => grouping([], extras),
  ElementGroupingPanel
);
export type { GroupingPanelProps } from "@adapttable/vue";
export type { GroupingExtras } from "@adapttable/vue/features";
