import { QTooltip } from "quasar";
import { h, type VNode } from "vue";

/** A control's hint: what goes on the control, and Quasar's tooltip inside it. */
export interface QuasarHint {
  readonly attrs: Readonly<Record<string, unknown>>;
  readonly tooltip: VNode | null;
}

/**
 * The hint of a control in Quasar's tooltip. The control keeps its own name;
 * a hint that says more than the name is its description. A disabled control
 * takes no pointer, so it keeps the native `title`.
 */
export function quasarHint(hint: {
  readonly text: string | undefined;
  readonly name?: string;
  readonly disabled?: boolean;
}): QuasarHint {
  const { text, name, disabled } = hint;
  if (!text) return { attrs: {}, tooltip: null };
  if (disabled) return { attrs: { title: text }, tooltip: null };
  return {
    attrs: { "aria-description": text === name ? undefined : text },
    tooltip: h(QTooltip, null, () => text),
  };
}
