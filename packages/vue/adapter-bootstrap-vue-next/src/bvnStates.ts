import type { KitSurfaceStates } from "@adapttable/vue/adapter";
import { BAlert } from "bootstrap-vue-next";
import { h } from "vue";

import { bvnButton } from "./controls/button";

/** What BootstrapVue Next draws for a failed load. */
export const bvnStates: KitSurfaceStates = {
  Error: ({ title, message, detail, retry }) =>
    h(
      BAlert,
      { modelValue: true, variant: "danger", title },
      {
        default: () => [
          message,
          detail
            ? h("small", { class: "d-block mt-1 text-break" }, detail)
            : null,
          retry
            ? h("div", { class: "mt-2" }, [bvnButton(retry.attrs, retry.label)])
            : null,
        ],
      }
    ),
};
