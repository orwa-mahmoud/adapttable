import type { Attrs } from "@adapttable/vue";
import { useControlRoot } from "@adapttable/vue/adapter";
import { Card } from "ant-design-vue";
import { type CSSProperties, defineComponent, h, mergeProps } from "vue";

/** The actual Ant Design Vue card root remains the semantic row and measurement target. */
export const AntdCard = defineComponent(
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
        Card,
        {
          ...mergeProps(
            { class: "adapttable-ant-design-vue-card" },
            nativeAttrs
          ),
          bodyStyle: props.bodyStyle,
          ref: control,
        },
        slots
      );
    };
  },
  {
    name: "AntdCard",
    props: ["attrs", "bodyStyle"],
    inheritAttrs: false,
  }
);
