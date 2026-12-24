import type { Attrs } from "@adapttable/vue";
import { useControlRoot } from "@adapttable/vue/adapter";
import { type CSSProperties, defineComponent, h, mergeProps } from "vue";
import { VaCard, VaCardActions, VaCardContent, VaCardTitle } from "vuestic-ui";

/** The Vuestic UI card root stays the semantic row and measurement target. */
export const VuesticCard = defineComponent(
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
        VaCard,
        {
          ...mergeProps({ class: "adapttable-vuestic-ui-card" }, nativeAttrs),
          ref: control,
        },
        {
          // Vuestic UI's own title and actions, when the caller fills them.
          default: () => [
            slots.header
              ? h(
                  VaCardTitle,
                  { class: "adapttable-vuestic-ui-card-title" },
                  { default: () => slots.header?.() }
                )
              : null,
            h(
              VaCardContent,
              {
                class: "adapttable-vuestic-ui-card-body",
                style: props.bodyStyle,
              },
              { default: () => slots.default?.() }
            ),
            slots.footer
              ? h(
                  VaCardActions,
                  { class: "adapttable-vuestic-ui-card-actions-bar" },
                  { default: () => slots.footer?.() }
                )
              : null,
          ],
        }
      );
    };
  },
  {
    name: "VuesticCard",
    props: ["attrs", "bodyStyle"],
    inheritAttrs: false,
  }
);
