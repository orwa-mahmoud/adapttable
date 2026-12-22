import type { TableLabels } from "@adapttable/core";

import { hiAssistant } from "../assistant/hi";
import { hiTable } from "../table/hi";

/**
 * Hindi (`hi`) label preset.
 *
 * @public
 */
export const hi: Required<TableLabels> = {
  ...hiTable,
  ...hiAssistant,
};
