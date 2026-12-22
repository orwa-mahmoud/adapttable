import type { TableLabels } from "@adapttable/core";

import { urAssistant } from "../assistant/ur";
import { urTable } from "../table/ur";

/**
 * Urdu (`ur`) label preset. Pairs with `dir="rtl"`.
 *
 * @public
 */
export const ur: Required<TableLabels> = {
  ...urTable,
  ...urAssistant,
};
