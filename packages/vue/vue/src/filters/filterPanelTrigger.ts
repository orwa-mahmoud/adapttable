import { h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import { funnelGlyph } from "../layout/glyphs";
import type { DataTableClassNames } from "../tableAdapterContracts";
import type { FilterPanelSlots } from "./filterPanelChrome";

/**
 * The Filters button of a kit whose button takes attributes and content: the
 * funnel, the caption and the number of filters set.
 *
 * @param control - What the binding hands the panel's `Trigger` slot.
 * @param names - The table's class names.
 * @param button - Draws the kit's button.
 * @returns The button.
 *
 * @public
 */
export function filterPanelTrigger(
  control: Parameters<FilterPanelSlots<unknown>["Trigger"]>[0],
  names: DataTableClassNames,
  button: (attrs: Attrs, content: VNodeChild) => VNodeChild
): VNodeChild {
  return button(
    {
      ...control.attrs,
      ref: control.triggerRef,
      class: names.filtersButton,
      onPointerdown: control.onPointerDown,
      onClick: control.onClick,
    },
    [
      funnelGlyph(
        {
          "data-adapttable-part": "filters-icon",
          class: names.filtersIcon,
          width: 16,
          height: 16,
          "aria-hidden": true,
        },
        { strokeWidth: 1.5 }
      ),
      control.label,
      control.count
        ? h(
            "span",
            {
              "data-adapttable-part": "filters-count",
              class: names.filtersCount,
            },
            String(control.count)
          )
        : null,
    ]
  );
}

/**
 * The host's class for one of the filter panel's own buttons.
 *
 * @param part - The button's part name.
 * @param names - The table's class names.
 * @returns The class.
 *
 * @public
 */
export function filterPanelButtonClass(
  part: string,
  names: DataTableClassNames
): string | undefined {
  if (part === "filters-clear") return names.filtersClear;
  if (part === "filters-close") return names.filtersClose;
  return names.filtersDone;
}
