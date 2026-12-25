/** The rows of a table's body that hold no data of the host's. */
import {
  EXTRA_ROW_PARTS,
  extraUncoveredColSpans,
} from "@adapttable/core/binding";
import { h, type VNode } from "vue";

import { mergeVueAttrs } from "../attrs";
import type { DataTableClassNames } from "../tableAdapterContracts";
import type { TableBodySlot } from "./tableModels";

/**
 * The row that stands in for the rows a window does not draw.
 *
 * @param slot - The body's slot.
 * @param names - The table's class names.
 * @returns The row.
 *
 * @public
 */
export function virtualSpacerRow(
  slot: Extract<TableBodySlot<never>, { readonly kind: "virtualPad" }>,
  names: Pick<DataTableClassNames, "virtualSpacer">
): VNode {
  return h(
    "tr",
    {
      key: slot.key,
      "aria-hidden": "true",
      class: names.virtualSpacer,
      "data-adapttable-part": "virtual-spacer",
    },
    [
      h("td", {
        colspan: slot.colSpan,
        style: { height: `${String(slot.height)}px`, padding: 0, border: 0 },
      }),
    ]
  );
}

/**
 * A row the host adds between its data, in the cells that no row above it
 * covers.
 *
 * @param slot - The body's slot.
 * @returns The row.
 *
 * @public
 */
export function extraRow(
  slot: Extract<TableBodySlot<never>, { readonly kind: "extra" }>
): VNode {
  const parts = EXTRA_ROW_PARTS[slot.extraKind];
  const spans = extraUncoveredColSpans(slot.colSpan, slot.coveredSlots);
  return h(
    "tr",
    { ...slot.attrs, key: slot.key, "data-adapttable-part": parts.row },
    spans.map((span, index) =>
      h(
        "td",
        mergeVueAttrs(
          {
            key: index,
            colspan: span,
            style: slot.fillStyle,
            "data-adapttable-part": parts.cell,
          },
          {}
        ),
        index === 0 ? [slot.render?.()] : []
      )
    )
  );
}
