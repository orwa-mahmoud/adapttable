import {
  createKitStatusBar,
  statusElementSlots,
} from "@adapttable/vue/adapter";
import { Primitive } from "reka-ui";
import { h } from "vue";

import { useRekaClasses } from "../context";

export const RekaStatusBar = /* @__PURE__ */ createKitStatusBar(
  "RekaStatusBar",
  () => {
    const names = useRekaClasses();
    return statusElementSlots(
      () => names.value,
      (tag, attrs, children) =>
        h(Primitive, { as: tag, ...attrs }, { default: children }),
      "at-reka"
    );
  }
);
