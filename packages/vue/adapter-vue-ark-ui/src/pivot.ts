import {
  PivotPanelChrome,
  type PivotPanelChromeProps,
  pivotSlots,
  withProps,
} from "@adapttable/vue/adapter";

import { arkButton } from "./controls/basic";
import { arkSelect } from "./controls/select";

export type PivotPanelProps = Omit<PivotPanelChromeProps, "slots">;

const slots = /* @__PURE__ */ pivotSlots(
  arkButton,
  ({ label, disabled, ...control }) =>
    arkSelect({ ...control, attrs: { "aria-label": label, disabled } }),
  "adapttable-ark-ui-pivot"
);

export const PivotPanel = /* @__PURE__ */ withProps(
  function PivotPanel(props: PivotPanelProps) {
    return PivotPanelChrome({ ...props, slots });
  },
  ["fields", "config", "onChange", "labels", "className"]
);
