/** Pivot configuration with Element Plus selects and buttons over the binding's Chrome. */
import "./pivot.css";

import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { elementButton } from "./controls/button";
import ElementSelect from "./controls/ElementSelect.vue";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  elementButton,
  ({ label, ...control }) =>
    h(ElementSelect, { ...control, "aria-label": label }),
  "adapttable-element-plus-pivot"
);

/** The pivot axes and measures, edited with Element Plus controls. */
export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
