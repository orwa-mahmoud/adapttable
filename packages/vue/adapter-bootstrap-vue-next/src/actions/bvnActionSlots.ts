import type { ActionButtonSlots } from "@adapttable/vue/adapter";
import { h } from "vue";

import { bvnButton } from "../controls/button";

export const bvnActionSlots: ActionButtonSlots = {
  Button: ({ attrs, icon, label }) =>
    bvnButton(attrs, [
      icon == null || icon === false
        ? null
        : h("span", { "aria-hidden": "true" }, icon),
      label,
    ]),
};
