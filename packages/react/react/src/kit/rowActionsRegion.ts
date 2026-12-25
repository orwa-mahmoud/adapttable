/** The place `rowActions()` and `rowPinning()` fill: one row's actions. */
import { rowSlotKey } from "@adapttable/core/binding";
import type { ReactNode } from "react";

import type { RowActionButtonsProps } from "./rowActions";

/**
 * What fills {@link ROW_ACTIONS}: one row's actions for any row type.
 *
 * @public
 */
export type RowActionsDraw = <TRow>(
  props: RowActionButtonsProps<TRow>
) => ReactNode;

/**
 * A row's actions, in its trailing cell or on its card. Row actions and row
 * pins share the place, so both features fill it with the kit's one component
 * and it is drawn once.
 *
 * @public
 */
export const ROW_ACTIONS = /* @__PURE__ */ rowSlotKey<RowActionsDraw>(
  "row-actions",
  { single: true }
);
