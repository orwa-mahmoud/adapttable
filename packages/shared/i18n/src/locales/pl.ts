import type { TableLabels } from "@adapttable/core";

import { plAssistant } from "../assistant/pl";
import { plTable } from "../table/pl";

/**
 * Polish (`pl`) label preset.
 *
 * @public
 */
export const pl: Required<TableLabels> = {
  ...plTable,
  ...plAssistant,
};
