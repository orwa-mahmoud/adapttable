import type { KitSurfaceStates } from "@adapttable/vue/adapter";
import { Alert, Spin } from "ant-design-vue";
import { h } from "vue";

import { antdButton } from "./controls/button";

/** What Ant Design Vue draws for a failed load and for a refresh. */
export const antdStates: KitSurfaceStates = {
  Error: ({ title, message, retry }) =>
    h(
      Alert,
      { type: "error", showIcon: true, message: title, description: message },
      retry
        ? {
            action: () =>
              antdButton({ ...retry.attrs, size: "small" }, retry.label),
          }
        : undefined
    ),
  Refreshing: ({ label }) => [h(Spin, { size: "small" }), label],
};
