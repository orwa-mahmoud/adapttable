import type { Attrs } from "@adapttable/vue";
import { attrsKey, useTargetAttrs } from "@adapttable/vue/adapter";
import { type Component, defineComponent, h, type VNodeChild } from "vue";

const RekaTarget = defineComponent(
  (
    props: { readonly component: Component; readonly targetAttrs: Attrs },
    { slots }
  ) => {
    const attrs = useTargetAttrs(() => props.targetAttrs);
    return () => h(props.component, attrs(), slots);
  },
  {
    name: "RekaTarget",
    props: ["component", "targetAttrs"],
    inheritAttrs: false,
  }
);

/** A stable instance boundary for controls assembled by Chrome render slots. */
export function rekaTarget(
  component: Component,
  attrs: Attrs,
  slots?: Record<string, () => VNodeChild>
) {
  return h(
    RekaTarget,
    {
      key: attrsKey(attrs),
      component,
      targetAttrs: attrs,
    },
    slots
  );
}
