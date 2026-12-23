import type { Attrs } from "@adapttable/vue";
import {
  isDangerColor,
  isElementRef,
  useElementRef,
} from "@adapttable/vue/adapter";
import { BButton } from "bootstrap-vue-next";
import {
  type ComponentPublicInstance,
  defineComponent,
  h,
  mergeProps,
  type PropType,
  shallowRef,
  type VNode,
  type VNodeChild,
} from "vue";

/**
 * Bootstrap's button variant: `primary` for the tone, the outlined `danger`
 * for a destructive action, a borderless `link` when quiet, and the outlined
 * secondary button everywhere else.
 */
function buttonVariant(
  attrs: Attrs
): "primary" | "link" | "outline-danger" | "outline-secondary" {
  if (attrs.tone === "primary" || attrs["aria-current"] === "page") {
    return "primary";
  }
  if (isDangerColor(String(attrs["data-color"]))) return "outline-danger";
  return attrs.text === true ? "link" : "outline-secondary";
}

const BvnButton = defineComponent(
  (
    props: {
      readonly attrs: Attrs;
      readonly content: VNodeChild;
    },
    { attrs }
  ) => {
    const control = shallowRef<ComponentPublicInstance>();
    useElementRef(
      () => {
        const target: unknown = control.value?.$el;
        if (target == null) return null;
        return target instanceof HTMLButtonElement ? target : null;
      },
      () => (isElementRef(props.attrs.ref) ? props.attrs.ref : undefined)
    );
    return () => {
      const incoming = mergeProps(props.attrs, attrs);
      const nativeAttrs = Object.fromEntries(
        Object.entries(incoming).filter(
          ([name]) =>
            name !== "ref" &&
            name !== "type" &&
            name !== "text" &&
            name !== "tone"
        )
      );
      const type = incoming.type;
      return h(
        BButton,
        {
          ...nativeAttrs,
          type: type === "submit" || type === "reset" ? type : "button",
          variant: buttonVariant(incoming),
          size: "sm",
          ref: control,
        },
        { default: () => props.content }
      );
    };
  },
  {
    name: "BvnButton",
    props: {
      attrs: { type: Object as PropType<Attrs> },
      content: {
        type: [String, Number, Boolean, Array, Object] as PropType<VNodeChild>,
        default: undefined,
      },
    },
    inheritAttrs: false,
  }
);

/**
 * BootstrapVue Next draws a native button; one setup scope owns its DOM ref.
 */
export function bvnButton(attrs: Attrs, content: VNodeChild): VNode {
  const key = attrs.key;
  return h(BvnButton, {
    key:
      typeof key === "string" ||
      typeof key === "number" ||
      typeof key === "symbol"
        ? key
        : undefined,
    attrs,
    content,
  });
}
