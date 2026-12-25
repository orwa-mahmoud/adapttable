import type { Attrs } from "@adapttable/vue";
import { attrsKey, useTargetAttrs } from "@adapttable/vue/adapter";
import {
  createVNode,
  defineComponent,
  h,
  resolveDynamicComponent,
  type VNodeChild,
} from "vue";

/**
 * An Ark part or factory element. Their prop types are too large to compare
 * with Vue's `Component` union, so the target resolves the part at render.
 */
export type ArkPart = object;

const ArkTarget = defineComponent(
  (
    props: { readonly component: ArkPart; readonly targetAttrs: Attrs },
    { slots }
  ) => {
    const attrs = useTargetAttrs(() => props.targetAttrs);
    return () =>
      createVNode(resolveDynamicComponent(props.component), attrs(), slots);
  },
  {
    name: "ArkTarget",
    props: ["component", "targetAttrs"],
    inheritAttrs: false,
  }
);

/** A stable instance boundary for controls assembled by Chrome render slots. */
export function arkTarget(
  component: ArkPart,
  attrs: Attrs,
  slots?: Record<string, () => VNodeChild>
) {
  return h(
    ArkTarget,
    {
      key: attrsKey(attrs),
      component,
      targetAttrs: attrs,
    },
    slots
  );
}
