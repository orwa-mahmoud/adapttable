/** Pivot configuration with Ant Design Vue selects and buttons over the binding's Chrome. */
import "./pivot.css";

import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import AntdSelect from "./controls/AntdSelect.vue";
import { antdButton } from "./controls/button";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  antdButton,
  ({ label, ...control }) => h(AntdSelect, { ...control, "aria-label": label }),
  "adapttable-ant-design-vue-pivot"
);

/** The pivot axes and measures, edited with Ant Design Vue controls. */
export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
