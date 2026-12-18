import type { Attrs } from "@adapttable/vue";
import { useElementRef } from "@adapttable/vue/adapter";
import { BCard, BCardBody } from "bootstrap-vue-next";
import {
  type ComponentPublicInstance,
  type CSSProperties,
  defineComponent,
  h,
  mergeProps,
  type PropType,
  shallowRef,
} from "vue";

import { isElementRef } from "../controls/ref";

/** The actual BootstrapVue Next card root remains the semantic row and measurement target. */
export const BvnCard = defineComponent(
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
        BCard,
        {
          ...mergeProps(
            { class: "adapttable-bootstrap-vue-next-card" },
            nativeAttrs
          ),
          // The card draws no body of its own, so the body the table gives
          // it can carry a style.
          noBody: true,
          ref: control,
        },
        {
          default: () =>
            h(
              BCardBody,
              {
                class: "adapttable-bootstrap-vue-next-card-body",
                style: props.bodyStyle,
              },
              slots
            ),
        }
      );
    };
  },
  {
    name: "BvnCard",
    props: {
      attrs: { type: Object as PropType<Attrs> },
      bodyStyle: { type: Object as PropType<CSSProperties | undefined> },
    },
    inheritAttrs: false,
  }
);
