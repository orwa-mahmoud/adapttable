import type { ActionButtonSlots } from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticButton } from "../controls/button";

export const vuesticActionSlots: ActionButtonSlots = {
  Button: ({ attrs, icon, label }) =>
    vuesticButton(attrs, [
      icon == null || icon === false
        ? null
        : h("span", { "aria-hidden": "true" }, icon),
      label,
    ]),
};
