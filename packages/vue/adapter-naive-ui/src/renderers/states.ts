import {
  statesOnDemand,
  type SurfaceEmptyProps,
} from "@adapttable/vue/adapter";
import { NEmpty } from "naive-ui";
import { h, type VNode } from "vue";

import { naiveButton } from "../controls/button";

/** The empty table: Naive UI's empty state, with clear when filters hide every row. */
export function NaiveEmpty(props: SurfaceEmptyProps): VNode {
  const clear = props.clear;
  return h(
    NEmpty,
    { ...props.attrs, description: props.message },
    {
      extra: clear
        ? () => naiveButton(clear.attrs, clear.label, { type: "primary" })
        : undefined,
    }
  );
}

/** Naive UI's alert and spinner, loaded with the first of the two states. */
export const naiveStates = /* @__PURE__ */ statesOnDemand(
  () => import("./loadStates").then((part) => part.naiveLoadStates),
  ({ attrs, content }) => naiveButton(attrs, content)
);
