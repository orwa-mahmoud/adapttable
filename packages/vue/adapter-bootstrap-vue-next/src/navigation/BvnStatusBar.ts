import { createKitStatusBar, statusTextSlots } from "@adapttable/vue/adapter";
import { h } from "vue";

import { useClassNames } from "../classNamesContext";

/**
 * BootstrapVue Next has no text component; a status reading is a span with
 * Bootstrap's own text utilities.
 */
export const BvnStatusBar = /* @__PURE__ */ createKitStatusBar(
  "BvnStatusBar",
  () => {
    const names = useClassNames();
    return statusTextSlots(
      () => names.value,
      (attrs, content) =>
        h(
          "span",
          { ...attrs, class: ["text-body-secondary", attrs.class] },
          content
        )
    );
  }
);
