import { ElTooltip } from "element-plus";
import { h, type VNode } from "vue";

type HintAttrs = Record<string, unknown>;

/**
 * A control with its hint in Element Plus's own tooltip. The control keeps its
 * name; a hint that says more than the name is its description. A disabled
 * control takes no pointer, so it keeps the native `title`. A
 * wrapper opens the tooltip, because Element Plus manages the state attributes
 * of the element that does.
 */
export function withElementHint(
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
        h("span", { style: { display: "inline-flex" } }, [
          draw({ "aria-description": description }),
        ]),
    }
  );
}
