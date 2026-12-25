import { createKitStatusBar, statusTextSlots } from "@adapttable/vue/adapter";
import { TypographyText } from "ant-design-vue";
import { h } from "vue";

import { useClassNames } from "../classNamesContext";

export const AntdStatusBar = /* @__PURE__ */ createKitStatusBar(
  "AntdStatusBar",
  () => {
    const names = useClassNames();
    return statusTextSlots(
      () => names.value,
      (attrs, content, stat) =>
        h(TypographyText, stat ? attrs : { type: "secondary", ...attrs }, {
          default: () => content,
        })
    );
  }
);
