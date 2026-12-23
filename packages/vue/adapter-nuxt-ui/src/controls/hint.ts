import UTooltip from "@nuxt/ui/components/Tooltip.vue";
import { h, type VNode } from "vue";

type HintAttrs = Record<string, unknown>;

/**
 * A control with its hint in Nuxt UI's tooltip, mounted where the table's
 * `UApp` mounts its overlays. The control keeps its own name; a hint that says
 * more than the name is its description. A disabled control takes no
 * pointer, so it keeps the native `title`.
 */
export function withNuxtHint(
  hint: {
    readonly text: string | undefined;
    readonly name?: string;
    readonly disabled?: boolean;
  },
  draw: (attrs: HintAttrs) => VNode
): VNode {
  const { text, name, disabled } = hint;
  if (!text) return draw({});
  if (disabled) return draw({ title: text });
  const description = text === name ? undefined : text;
  return h(
    UTooltip,
    { text },
    { default: () => draw({ "aria-description": description }) }
  );
}
