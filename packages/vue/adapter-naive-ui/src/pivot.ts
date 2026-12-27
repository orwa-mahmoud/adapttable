/** Pivot configuration with Naive UI selects and buttons over the binding's Chrome. */
import "./pivot.css";

import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";

import { naiveButton } from "./controls/button";
import { naiveSelect } from "./controls/select";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  naiveButton,
  ({ label, disabled, ...control }) =>
    naiveSelect({ ...control, attrs: { "aria-label": label, disabled } }),
  "adapttable-naive-pivot"
);

/** The pivot axes and measures, edited with Naive UI controls. */
export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
