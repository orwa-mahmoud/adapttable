/** Pivot configuration with Vuestic UI selects and buttons over the binding's Chrome. */
import "./pivot.css";

import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticButton } from "./controls/button";
import VuesticSelect from "./controls/VuesticSelect.vue";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  vuesticButton,
  ({ label, ...control }) =>
    h(VuesticSelect, { ...control, "aria-label": label }),
  "adapttable-vuestic-ui-pivot"
);

/** The pivot axes and measures, edited with Vuestic UI controls. */
export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
