import type { Attrs, ElementRef } from "@adapttable/vue";
import { useElementRef } from "@adapttable/vue/adapter";
import {
  type Component,
  type ComponentPublicInstance,
  defineComponent,
  h,
  type PropType,
  shallowRef,
  type VNodeChild,
} from "vue";

import { withoutAttributes } from "../controls/attributes";
import { htmlRoot } from "../controls/elementTarget";

/** What a primitive draws: its default slot, or its named slots. */
type ElementContent =
  (() => VNodeChild) | Readonly<Record<string, (() => VNodeChild) | undefined>>;

const NativeElement = defineComponent(
  (props: {
    readonly component: Component;
    readonly attrs: Attrs;
    readonly content: ElementContent;
  }) => {
    const instance = shallowRef<ComponentPublicInstance | null>(null);
    useElementRef(
      () => (instance.value ? htmlRoot(instance.value) : null),
      () =>
        typeof props.attrs.ref === "function"
          ? (props.attrs.ref as ElementRef)
          : undefined
    );
    return () => {
      const attrs = withoutAttributes(props.attrs, ["ref"]);
      return h(
        props.component,
        { ...attrs, ref: instance },
        typeof props.content === "function"
          ? { default: props.content }
          : props.content
      );
    };
  },
  {
    name: "NaiveSemanticElement",
    props: {
      component: { type: [Object, Function] as PropType<Component> },
      attrs: { type: Object as PropType<Attrs> },
      content: { type: [Function, Object] as PropType<ElementContent> },
    },
  }
);

/** Naive primitives have one semantic root; refs resolve through public $el. */
export function naiveElement(
  component: Component,
  attrs: Attrs,
  content: ElementContent = () => null
) {
  return h(NativeElement, {
    key: attrs.key as string | number | symbol | undefined,
    component,
    attrs,
    content,
  });
}
