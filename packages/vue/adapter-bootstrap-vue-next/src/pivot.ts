/** Pivot configuration with BootstrapVue Next selects and buttons over the binding's Chrome. */
import "./pivot.css";

import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { bvnButton } from "./controls/button";
import BvnSelect from "./controls/BvnSelect.vue";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  bvnButton,
  ({ label, ...control }) => h(BvnSelect, { ...control, "aria-label": label }),
  "adapttable-bootstrap-vue-next-pivot"
);

/** The pivot axes and measures, edited with BootstrapVue Next controls. */
export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
