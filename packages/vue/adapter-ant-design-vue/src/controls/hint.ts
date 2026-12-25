import { hintsIn } from "@adapttable/vue/adapter";
import { Tooltip } from "ant-design-vue";
import { h } from "vue";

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
export const withAntdHint = /* @__PURE__ */ hintsIn(({ key, text }, control) =>
  h(
    Tooltip,
    { key, title: text, getPopupContainer: hintContainer },
    { default: control }
  )
);
