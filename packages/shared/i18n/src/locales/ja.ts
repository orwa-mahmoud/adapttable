import type { TableLabels } from "@adapttable/core";

import { jaAssistant } from "../assistant/ja";
import { jaTable } from "../table/ja";

/**
 * Japanese (`ja`) label preset.
 *
 * @public
 */
export const ja: Required<TableLabels> = {
  ...jaTable,
  ...jaAssistant,
};
