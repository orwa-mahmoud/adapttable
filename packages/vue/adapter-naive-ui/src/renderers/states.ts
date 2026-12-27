import type {
  SurfaceActionProps,
  SurfaceEmptyProps,
  SurfaceErrorProps,
  SurfaceRefreshingProps,
} from "@adapttable/vue/adapter";
import { NAlert, NEmpty, NSpin } from "naive-ui";
import { h, type VNode } from "vue";

import { naiveButton } from "../controls/button";

function action(props: SurfaceActionProps, type: "primary" | "error"): VNode {
  return naiveButton(props.attrs, props.label, { type });
}

/** The empty table: Naive UI's empty state, with clear when filters hide every row. */
export function NaiveEmpty(props: SurfaceEmptyProps): VNode {
  const clear = props.clear;
  return h(
    NEmpty,
    { ...props.attrs, description: props.message },
    { extra: clear ? () => action(clear, "primary") : undefined }
  );
}

/** A failed load: Naive UI's error alert, with retry when the source can. */
export function NaiveError(props: SurfaceErrorProps): VNode {
  const retry = props.retry;
  return h(
    NAlert,
    { ...props.attrs, type: "error", title: props.title },
    {
      default: () => [
        h("p", { class: "adapttable-naive-error-message" }, props.message),
        props.detail
          ? h("small", { class: "adapttable-naive-error-detail" }, props.detail)
          : null,
        retry ? action(retry, "error") : null,
      ],
    }
  );
}

/** Rows loading again: Naive UI's spinner beside its label. */
export function NaiveRefreshing(props: SurfaceRefreshingProps): VNode {
  return h("div", props.attrs, [
    h(NSpin, { size: 14, "aria-hidden": "true" }),
    h("span", { class: "adapttable-naive-refreshing-label" }, props.label),
  ]);
}
