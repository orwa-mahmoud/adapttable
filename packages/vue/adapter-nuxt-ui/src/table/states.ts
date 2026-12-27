import type {
  SurfaceActionProps,
  SurfaceEmptyProps,
  SurfaceErrorProps,
  SurfaceRefreshingProps,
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

/** The empty table: Nuxt UI's empty state, with clear when filters hide every row. */
export function NuxtEmpty(props: SurfaceEmptyProps): VNode {
  const clear = props.clear;
  return h(
    UEmpty,
    { ...props.attrs, title: props.message },
    { actions: clear ? () => action(clear, "primary") : undefined }
  );
}

/** A failed load: Nuxt UI's error alert, with retry when the source can. */
export function NuxtError(props: SurfaceErrorProps): VNode {
  const retry = props.retry;
  return h(
    UAlert,
    {
      ...props.attrs,
      color: "error",
      variant: "subtle",
      title: props.title,
    },
    {
      description: () => [
        props.message,
        props.detail
          ? h("small", { class: "adapttable-nuxt-error-detail" }, props.detail)
          : null,
      ],
      actions: retry ? () => action(retry, "error") : undefined,
    }
  );
}

/** Rows loading again: Nuxt UI's indeterminate bar above its label. */
export function NuxtRefreshing(props: SurfaceRefreshingProps): VNode {
  return h("div", props.attrs, [
    h(UProgress, { modelValue: null, size: "2xs", "aria-hidden": "true" }),
    h("span", { class: "adapttable-nuxt-refreshing-label" }, props.label),
  ]);
}
