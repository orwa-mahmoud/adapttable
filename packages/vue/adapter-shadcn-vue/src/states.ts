import type {
  SurfaceActionProps,
  SurfaceEmptyProps,
  SurfaceErrorProps,
  SurfaceRefreshingProps,
} from "@adapttable/vue/adapter";
import { LoaderCircle } from "@lucide/vue";
import { h, type VNode } from "vue";

import Alert from "./components/alert/Alert.vue";
import AlertDescription from "./components/alert/AlertDescription.vue";
import AlertTitle from "./components/alert/AlertTitle.vue";
import { Button } from "./components/button";
import Empty from "./components/empty/Empty.vue";
import { shadcnControlAttrs } from "./controls";

function action(props: SurfaceActionProps): VNode {
  return h(
    Button,
    { variant: "outline", ...shadcnControlAttrs(props.attrs) },
    () => props.label
  );
}

/** The empty table: shadcn-vue's empty state, with clear when filters hide every row. */
export function ShadcnEmpty(props: SurfaceEmptyProps): VNode {
  const clear = props.clear;
  return h(Empty, props.attrs, () => [
    h("p", { class: "m-0" }, props.message),
    clear ? action(clear) : null,
  ]);
}

/** A failed load: shadcn-vue's destructive alert, with retry when the source can. */
export function ShadcnError(props: SurfaceErrorProps): VNode {
  const retry = props.retry;
  return h(Alert, props.attrs, () => [
    h(AlertTitle, null, () => props.title),
    h(AlertDescription, null, () => [
      h("p", { class: "m-0" }, props.message),
      props.detail
        ? h(
            "small",
            { class: "text-xs [overflow-wrap:anywhere]" },
            props.detail
          )
        : null,
    ]),
    retry
      ? h("div", { class: "col-start-2 row-span-2 row-start-1" }, [
          action(retry),
        ])
      : null,
  ]);
}

/** Rows loading again: a spinning lucide icon beside its label. */
export function ShadcnRefreshing(props: SurfaceRefreshingProps): VNode {
  return h("div", props.attrs, [
    h(LoaderCircle, {
      class: "me-2 inline size-4 animate-spin",
      "aria-hidden": true,
    }),
    props.label,
  ]);
}
