import type { Attrs } from "@adapttable/vue";
import {
  attrsKey,
  type TargetAttrs,
  useTargetAttrs as useBindingTargetAttrs,
} from "@adapttable/vue/adapter";
import { type Component, defineComponent, h, type VNodeChild } from "vue";

/**
 * Headless UI merges the handlers it is given only when each is one function,
 * and drops a list. Vue's own merge produces lists, so fold each into one.
 */
export function singleHandlers(attrs: Attrs): Attrs {
  const out: Record<string, unknown> = { ...attrs };
  for (const [name, value] of Object.entries(attrs)) {
    if (!name.startsWith("on") || !Array.isArray(value)) continue;
    const handlers = value.filter(
      (handler): handler is (...args: unknown[]) => unknown =>
        typeof handler === "function"
    );
    out[name] = (...args: unknown[]) => {
      for (const handler of handlers) handler(...args);
    };
  }
  return out;
}

/** The binding's target attributes, with each handler as Headless UI takes it. */
export const useTargetAttrs = (attrs: () => Attrs): TargetAttrs =>
  useBindingTargetAttrs(() => singleHandlers(attrs()));

const HeadlessTarget = defineComponent(
  (
    props: { readonly component: Component; readonly targetAttrs: Attrs },
    { slots }
  ) => {
    const attrs = useTargetAttrs(() => props.targetAttrs);
    return () => h(props.component, attrs(), slots);
  },
  {
    name: "HeadlessTarget",
    props: ["component", "targetAttrs"],
    inheritAttrs: false,
  }
);

/** A stable instance boundary for controls assembled by Chrome render slots. */
export function headlessTarget(
  component: Component,
  attrs: Attrs,
  slots?: Record<string, () => VNodeChild>,
  instanceRef?: (instance: unknown) => void
) {
  return h(
    HeadlessTarget,
    {
      key: attrsKey(attrs),
      component,
      targetAttrs: attrs,
      ref: instanceRef,
    },
    slots
  );
}
