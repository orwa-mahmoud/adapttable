/** The funnel a header opens its filter from, apart from the kit's button. */
import { mergeProps, type VNodeChild } from "vue";

import { funnelGlyph } from "../layout/glyphs";
import type { FilterTriggerProps } from "./filterPanelChrome";

/**
 * Draws a header's filter trigger with a kit's own button.
 *
 * @param control - What the binding hands the trigger.
 * @param names - The table's class names.
 * @param button - Draws the kit's button.
 *
 * @public
 */
export function headerFilterTrigger(
  control: FilterTriggerProps,
  names: {
    readonly filterHeaderButton?: string;
    readonly filterHeaderTrigger?: string;
  },
  button: (
    attrs: Readonly<Record<string, unknown>>,
    content: VNodeChild
  ) => VNodeChild
): VNodeChild {
  return button(
    {
      ...mergeProps(control.attrs, {
        class: [names.filterHeaderButton, names.filterHeaderTrigger],
        "aria-label": control.label,
        "data-active": control.count > 0 ? "" : undefined,
        onPointerdown: control.onPointerDown,
        onClick: control.onClick,
      }),
      ref: control.triggerRef,
    },
    funnelGlyph({
      width: 16,
      height: 16,
      fill: "currentColor",
      "aria-hidden": true,
    })
  );
}
