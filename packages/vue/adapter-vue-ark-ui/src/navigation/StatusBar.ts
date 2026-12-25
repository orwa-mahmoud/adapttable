import {
  createKitStatusBar,
  statusElementSlots,
} from "@adapttable/vue/adapter";
import { ark } from "@ark-ui/vue/factory";
import { h } from "vue";

import { useArkClasses } from "../context";

export const ArkStatusBar = /* @__PURE__ */ createKitStatusBar(
  "ArkStatusBar",
  () => {
    const names = useArkClasses();
    return statusElementSlots(
      () => names.value,
      (tag, attrs, children) => h(ark[tag], attrs, { default: children }),
      "adapttable-ark-ui"
    );
  }
);
