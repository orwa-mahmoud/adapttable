import type {
  SurfaceActionProps,
  SurfaceEmptyProps,
  SurfaceErrorProps,
  SurfaceRefreshingProps,
} from "@adapttable/vue/adapter";
import { h, type VNode } from "vue";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import { VEmptyState } from "vuetify/components/VEmptyState";
import { VProgressLinear } from "vuetify/components/VProgressLinear";

import { VuetifySurface } from "./VuetifySurface";

function action(props: SurfaceActionProps, color?: string): VNode {
  return h(
    VuetifySurface,
    {
      component: VBtn,
      attrs: { ...props.attrs, variant: "tonal", color },
    },
    () => props.label
  );
}

/** The empty table: Vuetify's empty state, with clear when filters hide every row. */
export function VuetifyEmpty(props: SurfaceEmptyProps): VNode {
  const clear = props.clear;
  return h(
    VuetifySurface,
    {
      component: VEmptyState,
      attrs: { ...props.attrs, title: props.message, size: 64 },
    },
    {
      actions: clear ? () => action(clear, "primary") : undefined,
    }
  );
}

/** A failed load: Vuetify's error alert, with retry when the source can. */
export function VuetifyError(props: SurfaceErrorProps): VNode {
  const retry = props.retry;
  return h(
    VuetifySurface,
    {
      component: VAlert,
      attrs: {
        ...props.attrs,
        type: "error",
        variant: "tonal",
        title: props.title,
        text: props.message,
      },
    },
    {
      default: props.detail
        ? () =>
            h(
              "small",
              { class: "adapttable-vuetify-error-detail text-caption" },
              props.detail
            )
        : undefined,
      append: retry ? () => action(retry, "error") : undefined,
    }
  );
}

/** Rows loading again: Vuetify's indeterminate line above its label. */
export function VuetifyRefreshing(props: SurfaceRefreshingProps): VNode {
  return h("div", props.attrs, [
    h(VProgressLinear, {
      indeterminate: true,
      color: "primary",
      height: 2,
      "aria-hidden": "true",
    }),
    h("span", { class: "adapttable-vuetify-refreshing-label" }, props.label),
  ]);
}
