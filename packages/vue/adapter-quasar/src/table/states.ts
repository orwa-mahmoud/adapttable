import type {
  SurfaceActionProps,
  SurfaceEmptyProps,
  SurfaceErrorProps,
  SurfaceRefreshingProps,
} from "@adapttable/vue/adapter";
import { QBanner, QLinearProgress } from "quasar";
import { h, type VNode } from "vue";

import QuasarButton from "../controls/QuasarButton.vue";

function action(props: SurfaceActionProps, color: string): VNode {
  return h(QuasarButton, {
    attrs: { ...props.attrs, color },
    label: props.label,
  });
}

/** The empty table: Quasar's banner, with clear when filters hide every row. */
export function QuasarEmpty(props: SurfaceEmptyProps): VNode {
  const clear = props.clear;
  return h(
    QBanner,
    {
      ...props.attrs,
      rounded: true,
      class: ["adapttable-quasar-empty", props.attrs.class],
    },
    {
      default: () => props.message,
      action: clear ? () => action(clear, "primary") : undefined,
    }
  );
}

/** A failed load: Quasar's negative banner, with retry when the source can. */
export function QuasarError(props: SurfaceErrorProps): VNode {
  const retry = props.retry;
  return h(
    QBanner,
    {
      ...props.attrs,
      rounded: true,
      class: ["adapttable-quasar-error", props.attrs.class],
    },
    {
      default: () => [
        h("strong", { class: "adapttable-quasar-error-title" }, props.title),
        h("div", props.message),
        props.detail
          ? h(
              "small",
              { class: "adapttable-quasar-error-detail text-caption" },
              props.detail
            )
          : null,
      ],
      action: retry ? () => action(retry, "negative") : undefined,
    }
  );
}

/** Rows loading again: Quasar's indeterminate line above its label. */
export function QuasarRefreshing(props: SurfaceRefreshingProps): VNode {
  return h("div", props.attrs, [
    h(QLinearProgress, {
      indeterminate: true,
      color: "primary",
      size: "2px",
      "aria-hidden": "true",
    }),
    h("span", { class: "adapttable-quasar-refreshing-label" }, props.label),
  ]);
}
