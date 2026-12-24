import type {
  KitSurfaceStates,
  SurfaceActionProps,
} from "@adapttable/vue/adapter";
import UAlert from "@nuxt/ui/components/Alert.vue";
import UEmpty from "@nuxt/ui/components/Empty.vue";
import UProgress from "@nuxt/ui/components/Progress.vue";
import { h, type VNode } from "vue";

import NuxtButton from "../controls/NuxtButton.vue";

function action(props: SurfaceActionProps, color: "primary" | "error"): VNode {
  return h(
    NuxtButton,
    { attrs: { ...props.attrs, color, variant: "soft" } },
    () => props.label
  );
}

/** What Nuxt UI draws for an empty table, a failed load and a refresh. */
export const nuxtStates: KitSurfaceStates = {
  Empty: ({ message, clear }) =>
    h(
      UEmpty,
      { title: message },
      { actions: clear ? () => action(clear, "primary") : undefined }
    ),
  Error: ({ title, message, retry }) =>
    h(
      UAlert,
      { color: "error", variant: "subtle", title, description: message },
      { actions: retry ? () => action(retry, "error") : undefined }
    ),
  // An indeterminate bar above its label.
  Refreshing: ({ label }) => [
    h(UProgress, { modelValue: null, size: "2xs", "aria-hidden": "true" }),
    h("span", { class: "adapttable-nuxt-refreshing-label" }, label),
  ],
};
