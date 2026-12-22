import type { TableLabels } from "@adapttable/core";

import { trAssistant } from "../assistant/tr";
import { trTable } from "../table/tr";

/**
 * Turkish (`tr`) label preset.
 *
 * @public
 */
export const tr: Required<TableLabels> = {
  ...trTable,
  ...trAssistant,
};
