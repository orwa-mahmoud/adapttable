import { createKitStatusBar, statusTextSlots } from "@adapttable/vue/adapter";
import { h } from "vue";

import { useClassNames } from "../classNamesContext";

/** Vuestic UI has no text component; a reading takes its secondary text colour. */
export const VuesticStatusBar = /* @__PURE__ */ createKitStatusBar(
  "VuesticStatusBar",
  () => {
    const names = useClassNames();
    return statusTextSlots(
      () => names.value,
      (attrs, content) =>
        h(
          "span",
          { ...attrs, class: ["va-text-secondary", attrs.class] },
          content
        )
    );
  }
);
