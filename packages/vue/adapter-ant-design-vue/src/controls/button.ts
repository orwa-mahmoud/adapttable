import type { Attrs } from "@adapttable/vue";
import { isDangerColor, useControlRoot } from "@adapttable/vue/adapter";
import { Button } from "ant-design-vue";
import {
  defineComponent,
  h,
  mergeProps,
  type VNode,
  type VNodeChild,
} from "vue";

/** Ant Design Vue's button type: `primary` for the tone and
 * the current page, `text` when quiet. */
function buttonType(attrs: Attrs): "primary" | "text" | undefined {
  if (attrs.tone === "primary" || attrs["aria-current"] === "page") {
    return "primary";
  }
  return attrs.text === true ? "text" : undefined;
}

const AntdButton = defineComponent(
  (
    props: {
      readonly attrs: Attrs;
      readonly content: VNodeChild;
    },
    { attrs }
  ) => {
    const control = useControlRoot(
      () => props.attrs,
      (target) => target instanceof HTMLButtonElement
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
      const htmlType = type === "submit" || type === "reset" ? type : "button";
      return h(
        Button,
        {
          ...nativeAttrs,
          htmlType,
          type: buttonType(incoming),
          danger: isDangerColor(String(incoming["data-color"])),
          ref: control,
        },
        { default: () => props.content }
      );
    };
  },
  {
    name: "AntdButton",
    props: ["attrs", "content"],
    inheritAttrs: false,
  }
);

/**
 * Ant Design Vue retains its native button; one setup scope owns its DOM ref.
 */
export function antdButton(attrs: Attrs, content: VNodeChild): VNode {
  const key = attrs.key;
  return h(AntdButton, {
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
