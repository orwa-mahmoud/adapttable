import { h, type VNode } from "vue";
import { VTooltip } from "vuetify/components/VTooltip";

type HintAttrs = Record<string, unknown>;

/** Where an overlay mounts: the fullscreen table, else Vuetify's own layer. */
export function overlayAttach(): HTMLElement | false {
  if (typeof document === "undefined") return false;
  const fullscreen = document.fullscreenElement;
  return fullscreen instanceof HTMLElement ? fullscreen : false;
}

/**
 * A control with its hint in Vuetify's tooltip. The control keeps its own
 * name; a hint that says more than the name is its description. A disabled
 * control takes no pointer, so it keeps the native `title`.
 */
export function withVuetifyHint(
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
    VTooltip,
    { text, location: "top", attach: overlayAttach() },
    {
      activator: ({ props }: { readonly props: HintAttrs }) =>
        draw({
          ...props,
          "aria-describedby": undefined,
          "aria-description": description,
        }),
    }
  );
}
