import { BTooltip } from "bootstrap-vue-next";
import { h, type VNode } from "vue";

type HintAttrs = Record<string, unknown>;

/**
 * A control with its hint in BootstrapVue Next's own tooltip. The control keeps its
 * name; a hint that says more than the name is its description. A disabled
 * control takes no pointer, so it keeps the native `title`.
 */
export function withBvnHint(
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
    BTooltip,
    // Beside its control, so it shows in a fullscreen table too.
    { key, noninteractive: true, strategy: "fixed", lazy: true },
    {
      target: () => draw({ "aria-description": description }),
      default: () => text,
    }
  );
}
