import {
  createKitStatusBar,
  statusElementSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { useHeadlessClasses } from "../context";
import { HeadlessPrimitive } from "../controls/primitive";

export const HeadlessStatusBar = /* @__PURE__ */ createKitStatusBar(
  "HeadlessStatusBar",
  () => {
    const names = useHeadlessClasses();
    return statusElementSlots(
      () => names.value,
      (tag, attrs, children) =>
        h(HeadlessPrimitive, { as: tag, ...attrs }, { default: children }),
      "at-headless"
    );
  }
);
