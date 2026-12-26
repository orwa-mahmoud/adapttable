import type { TableLabels } from "@adapttable/core";

import { heAssistant } from "../assistant/he";
import { heTable } from "../table/he";

/**
 * Hebrew (`he`) label preset. Pairs with `dir="rtl"`.
 *
 * @public
 */
export const he: Required<TableLabels> = {
  ...heTable,
  ...heAssistant,
};
