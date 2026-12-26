import type { TableLabels } from "@adapttable/core";

import { koAssistant } from "../assistant/ko";
import { koTable } from "../table/ko";

/**
 * Korean (`ko`) label preset.
 *
 * @public
 */
export const ko: Required<TableLabels> = {
  ...koTable,
  ...koAssistant,
};
