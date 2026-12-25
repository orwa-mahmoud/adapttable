import { Tooltip } from "ant-design-vue";
import { h, type VNode } from "vue";

type HintAttrs = Record<string, unknown>;

/** Where the hint mounts: the fullscreen table, else the page's body. */
function hintContainer(): HTMLElement {
  const fullscreen = document.fullscreenElement;
  return fullscreen instanceof HTMLElement ? fullscreen : document.body;
}

/**
 * A control with its hint in Ant Design Vue's own tooltip. The control keeps its
 * name; a hint that says more than the name is its description. A disabled
 * control takes no pointer, so it keeps the native `title`.
 */
export function withAntdHint(
  hint: {
    readonly text: string | undefined;
    readonly name?: string;
    readonly disabled?: boolean;
    readonly key?: PropertyKey;
  },
  draw: (attrs: HintAttrs) => VNode
): VNode {
  const { text, name, disabled, key } = hint;
  if (!text) return draw({ key });
  if (disabled) return draw({ key, title: text });
  const description = text === name ? undefined : text;
  return h(
    Tooltip,
    { key, title: text, getPopupContainer: hintContainer },
    { default: () => draw({ "aria-description": description }) }
  );
}
