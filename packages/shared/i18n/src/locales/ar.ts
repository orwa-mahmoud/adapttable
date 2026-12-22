import type { TableLabels } from "@adapttable/core";

import { arAssistant } from "../assistant/ar";
import { arTable } from "../table/ar";

/**
 * Arabic (`ar`) label preset. Pairs with `dir="rtl"`.
 *
 * @public
 */
export const ar: Required<TableLabels> = {
  ...arTable,
  ...arAssistant,
};
