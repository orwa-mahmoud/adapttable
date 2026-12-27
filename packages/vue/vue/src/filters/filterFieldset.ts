/** The group around a filter field made of several controls. */
import { h, type VNode, type VNodeChild } from "vue";

import type { DataTableClassNames } from "../tableAdapterContracts";

/**
 * A filter field of several controls, such as a checklist, named by its label.
 *
 * @param label - The filter's label.
 * @param names - The table's class names.
 * @param field - The controls.
 * @returns The group.
 *
 * @public
 */
export function filterFieldset(
  label: string,
  names: DataTableClassNames,
  field: VNodeChild
): VNode {
  return h(
    "fieldset",
    { class: names.filterField, "data-adapttable-part": "filter-field" },
    [
      h(
        "legend",
        { class: names.filterLabel, "data-adapttable-part": "filter-label" },
        label
      ),
      field,
    ]
  );
}
