/** The place `selection()` and `bulkActions()` fill: the selection checkboxes. */
import { featureSlotKey } from "@adapttable/core/binding";

import type { KitCheckboxProps } from "./primitives";

/**
 * A selection checkbox: one row's, or the header's for every row on screen.
 * Both selection features fill it with the kit's one component, and it is
 * drawn once.
 *
 * @public
 */
export const ROW_CHECKBOX = /* @__PURE__ */ featureSlotKey<KitCheckboxProps>(
  "row-checkbox",
  { single: true }
);
