import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";

import { rekaButton } from "./controls/basic";
import { rekaSelect } from "./controls/select";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  rekaButton,
  ({ label, disabled, ...control }) =>
    rekaSelect({ ...control, attrs: { "aria-label": label, disabled } }),
  "at-reka-pivot"
);

export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
