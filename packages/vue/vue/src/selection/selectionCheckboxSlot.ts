/** The place a kit's selection features fill with the kit's checkbox. */
import {
  devWarn,
  type FeatureRender,
  featureSlotKey,
  missingFeature,
  type SlotFill,
  slotRender,
} from "@adapttable/core/binding";
import type { VNodeChild } from "vue";

import { renderFeatureSlot } from "../features/tableFeature";
import type { SelectionCheckboxProps } from "../layout/tableChrome";

/**
 * What a kit's selection checkbox is drawn from.
 *
 * @public
 */
export interface SelectionCheckboxDrawProps extends SelectionCheckboxProps {
  /** Whether it stands on a card, where it takes a whole fingertip. */
  readonly mobile: boolean;
}

/** The slot of the selection checkbox: a row, a card or the header draws it. */
export const SELECTION_CHECKBOX =
  /* @__PURE__ */ featureSlotKey<SelectionCheckboxDrawProps>(
    "selection-checkbox",
    { single: true }
  );

/**
 * The feature fill that draws the checkbox of a row, a card and the header.
 * A kit's `selection()` and `bulkActions()` carry it.
 *
 * @param draw - Draws the kit's checkbox.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function selectionCheckboxDraw(
  draw: (props: SelectionCheckboxDrawProps) => VNodeChild
): FeatureRender<never, VNodeChild> {
  return slotRender(SELECTION_CHECKBOX, draw);
}

/** The checkbox the table's features bring, or a notice where none does. */
export function drawSelectionCheckbox(
  fills: ReadonlyMap<string, readonly SlotFill<VNodeChild>[]>,
  props: SelectionCheckboxDrawProps
): VNodeChild {
  devWarn(() =>
    missingFeature({
      feature: "selection",
      entry: "/selection",
      uses: { "the row checkboxes": !fills.has(SELECTION_CHECKBOX.id) },
    })
  );
  return renderFeatureSlot(SELECTION_CHECKBOX, fills, props)[0] ?? null;
}
