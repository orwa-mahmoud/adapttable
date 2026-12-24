/** Pivot configuration with Quasar selects and buttons over the binding's Chrome. */
import "./pivot.css";

import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import QuasarButton from "./controls/QuasarButton.vue";
import QuasarSelect from "./controls/QuasarSelect.vue";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  (attrs, label) => h(QuasarButton, { attrs, label }),
  ({ label, disabled, ...control }) =>
    h(QuasarSelect, { control: { ...control, label, attrs: { disabled } } }),
  "adapttable-quasar-pivot"
);

/** The pivot axes and measures, edited with Quasar controls. */
export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
