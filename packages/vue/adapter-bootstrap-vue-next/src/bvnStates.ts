import type { KitSurfaceStates } from "@adapttable/vue/adapter";
import { BAlert } from "bootstrap-vue-next";
import { h } from "vue";

import { bvnButton } from "./controls/button";

/** What BootstrapVue Next draws for a failed load. */
export const bvnStates: KitSurfaceStates = {
  Error: ({ title, message, retry }) =>
    h(
      BAlert,
      { modelValue: true, variant: "danger", title },
      {
        default: () => [
          message,
          retry
            ? h("div", { class: "mt-2" }, [bvnButton(retry.attrs, retry.label)])
            : null,
        ],
      }
    ),
};
