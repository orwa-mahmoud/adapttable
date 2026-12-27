import { type TableLabels } from "@adapttable/core";

import { enAssistant } from "../assistant/en";
import { enTable } from "../table/en";

/**
 * English (`en`) label preset.
 *
 * @public
 */
export const en: Required<TableLabels> = {
  ...enTable,
  ...enAssistant,
};
