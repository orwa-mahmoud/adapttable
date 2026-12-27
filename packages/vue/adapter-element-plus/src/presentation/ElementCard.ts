import type { Attrs } from "@adapttable/vue";
import { useControlRoot } from "@adapttable/vue/adapter";
import { ElCard } from "element-plus";
import { type CSSProperties, defineComponent, h, mergeProps } from "vue";

/** The actual ElCard root remains the semantic row and measurement target. */
export const ElementCard = defineComponent(
  (
    props: { readonly attrs: Attrs; readonly bodyStyle?: CSSProperties },
    { slots, attrs }
  ) => {
    const control = useControlRoot(() => props.attrs);
    return () => {
      const incoming = mergeProps(props.attrs, attrs);
      const nativeAttrs = Object.fromEntries(
        Object.entries(incoming).filter(([name]) => name !== "ref")
      );
      return h(
        ElCard,
        {
          ...mergeProps({ class: "adapttable-element-plus-card" }, nativeAttrs),
          shadow: "never",
          bodyClass: "adapttable-element-plus-card-body",
          bodyStyle: props.bodyStyle,
          ref: control,
        },
        slots
      );
    };
  },
  {
    name: "ElementCard",
    props: ["attrs", "bodyStyle"],
    inheritAttrs: false,
  }
);
