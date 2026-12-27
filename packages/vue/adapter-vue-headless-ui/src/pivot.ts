import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";

import { headlessButton } from "./controls/basic";
import { headlessSelect } from "./controls/select";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  headlessButton,
  ({ label, disabled, ...control }) =>
    headlessSelect({ ...control, attrs: { "aria-label": label, disabled } }),
  "at-headless-pivot"
);

export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
