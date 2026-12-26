import type { TableLabels } from "@adapttable/core";

import { itAssistant } from "../assistant/it";
import { itTable } from "../table/it";

/**
 * Italian (`it`) label preset.
 *
 * @public
 */
export const it: Required<TableLabels> = {
  ...itTable,
  ...itAssistant,
};
