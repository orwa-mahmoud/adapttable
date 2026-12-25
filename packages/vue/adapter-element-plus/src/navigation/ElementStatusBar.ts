import { createKitStatusBar, statusTextSlots } from "@adapttable/vue/adapter";
import { ElText } from "element-plus";
import { h } from "vue";

import { useClassNames } from "../classNamesContext";

export const ElementStatusBar = /* @__PURE__ */ createKitStatusBar(
  "ElementStatusBar",
  () => {
    const names = useClassNames();
    return statusTextSlots(
      () => names.value,
      (attrs, content, stat) =>
        h(ElText, stat ? attrs : { type: "info", ...attrs }, {
          default: () => content,
        })
    );
  }
);
