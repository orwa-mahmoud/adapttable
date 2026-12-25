import { hintsIn } from "@adapttable/vue/adapter";
import { ElTooltip } from "element-plus";
import { h } from "vue";

/**
 * A control with its hint in Element Plus's own tooltip. The control keeps its
 * name; a hint that says more than the name is its description. A disabled
 * control takes no pointer, so it keeps the native `title`. A
 * wrapper opens the tooltip, because Element Plus manages the state attributes
 * of the element that does.
 */
export const withElementHint = /* @__PURE__ */ hintsIn(
  ({ key, text }, control) =>
    h(
      ElTooltip,
      // Beside its control, so it shows in a fullscreen table too. The tooltip
      // takes no key: a key it takes never presses the control.
      {
        key,
        content: text,
        teleported: false,
        strategy: "fixed",
        triggerKeys: [],
      },
      {
        default: () =>
          h("span", { style: { display: "inline-flex" } }, [control()]),
      }
    )
);
