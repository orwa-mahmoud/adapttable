import type { KitSurfaceStates } from "@adapttable/vue/adapter";
import { NAlert, NSpin } from "naive-ui";
import { h } from "vue";

import { naiveButton } from "../controls/button";

/** What Naive UI draws for a failed load and for rows loading again. */
export const naiveLoadStates: KitSurfaceStates = {
  Error: ({ title, message, retry }) =>
    h(
      NAlert,
      { type: "error", title },
      {
        default: () => [
          h("p", { class: "adapttable-naive-error-message" }, message),
          retry
            ? naiveButton(retry.attrs, retry.label, { type: "error" })
            : null,
        ],
      }
    ),
  Refreshing: ({ label }) => [
    h(NSpin, { size: 14, "aria-hidden": "true" }),
    h("span", { class: "adapttable-naive-refreshing-label" }, label),
  ],
};
