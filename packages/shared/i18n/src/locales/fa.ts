import type { TableLabels } from "@adapttable/core";

import { faAssistant } from "../assistant/fa";
import { faTable } from "../table/fa";

/**
 * Persian / Farsi (`fa`) label preset. Pairs with `dir="rtl"`.
 *
 * @public
 */
export const fa: Required<TableLabels> = {
  ...faTable,
  ...faAssistant,
};
