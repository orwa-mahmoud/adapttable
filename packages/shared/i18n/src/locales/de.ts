import type { TableLabels } from "@adapttable/core";

import { deAssistant } from "../assistant/de";
import { deTable } from "../table/de";

/**
 * German (`de`) label preset.
 *
 * @public
 */
export const de: Required<TableLabels> = {
  ...deTable,
  ...deAssistant,
};
