import type { Attrs } from "@adapttable/vue";
import { useElementRef } from "@adapttable/vue/adapter";
import {
  type ComponentPublicInstance,
  type CSSProperties,
  defineComponent,
  h,
  mergeProps,
  type PropType,
  shallowRef,
} from "vue";
import { VaCard, VaCardContent } from "vuestic-ui";

import { isElementRef } from "../controls/ref";

/** The Vuestic UI card root stays the semantic row and measurement target. */
export const VuesticCard = defineComponent(
  (
    props: { readonly attrs: Attrs; readonly bodyStyle?: CSSProperties },
    { slots, attrs }
  ) => {
    const control = shallowRef<ComponentPublicInstance>();
    useElementRef(
      () => {
        const target: unknown = control.value?.$el;
        if (target == null) return null;
        return target instanceof HTMLElement ? target : null;
      },
      () => (isElementRef(props.attrs.ref) ? props.attrs.ref : undefined)
    );
    return () => {
      const incoming = mergeProps(props.attrs, attrs);
      const nativeAttrs = Object.fromEntries(
        Object.entries(incoming).filter(([name]) => name !== "ref")
      );
      return h(
        VaCard,
        {
          ...mergeProps({ class: "adapttable-vuestic-ui-card" }, nativeAttrs),
          ref: control,
        },
        {
          default: () =>
            h(
              VaCardContent,
              {
                class: "adapttable-vuestic-ui-card-body",
                style: props.bodyStyle,
              },
              { default: () => slots.default?.() }
            ),
        }
      );
    };
  },
  {
    name: "VuesticCard",
    props: {
      attrs: { type: Object as PropType<Attrs> },
      bodyStyle: { type: Object as PropType<CSSProperties | undefined> },
    },
    inheritAttrs: false,
  }
);
