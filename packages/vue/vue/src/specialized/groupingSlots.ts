import { h } from "vue";

import { toVueAttrs } from "../attrs";
import type { DataTableClassNames } from "../tableAdapterContracts";
import type { GroupingPanelSlots } from "./groupingPanel";

/**
 * The grouping panel's drop area that takes a column out of the grouping. It
 * holds no control, so it is the same in every kit that styles it by class.
 *
 * @param names - The table's class names.
 * @returns The panel's `RemoveZone` slot.
 *
 * @public
 */
export function groupingRemoveZone(
  names: () => DataTableClassNames
): GroupingPanelSlots["RemoveZone"] {
  return ({ label, active, dropProps, ...attrs }) =>
    h(
      "span",
      {
        ...attrs,
        ...toVueAttrs({ ...dropProps }),
        class: names().groupingRemoveZone,
        "aria-label": label,
        "data-active": active ? "" : undefined,
      },
      label
    );
}

/**
 * The grouping panel's caption of one aggregated column, around the controls
 * the kit draws for it.
 *
 * @param names - The table's class names.
 * @returns The panel's `AggregationItem` slot.
 *
 * @public
 */
export function groupingAggregationItem(
  names: () => DataTableClassNames
): GroupingPanelSlots["AggregationItem"] {
  return ({ label, readOnly, readOnlyLabel, children, ...attrs }) =>
    h(
      "span",
      {
        ...attrs,
        class: names().groupingAggregationItem,
        "data-read-only": readOnly ? "" : undefined,
      },
      [h("span", label), readOnly ? h("span", readOnlyLabel) : null, children]
    );
}
