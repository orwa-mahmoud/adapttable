/** Pivot configuration with Nuxt UI selects and buttons over the binding's Chrome. */
import "./pivot.css";

import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import NuxtButton from "./controls/NuxtButton.vue";
import NuxtSelect from "./controls/NuxtSelect.vue";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  (attrs, label) => h(NuxtButton, { attrs }, () => label),
  ({ label, disabled, ...control }) =>
    h(NuxtSelect, { control: { ...control, label, attrs: { disabled } } }),
  "adapttable-nuxt-pivot"
);

/** The pivot axes and measures, edited with Nuxt UI controls. */
export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
