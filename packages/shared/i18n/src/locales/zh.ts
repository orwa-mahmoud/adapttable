import type { TableLabels } from "@adapttable/core";

import { zhAssistant } from "../assistant/zh";
import { zhTable } from "../table/zh";

/**
 * Simplified Chinese (`zh`) label preset.
 *
 * @public
 */
export const zh: Required<TableLabels> = {
  ...zhTable,
  ...zhAssistant,
};
