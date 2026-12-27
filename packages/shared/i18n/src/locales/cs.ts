import type { TableLabels } from "@adapttable/core";

import { csAssistant } from "../assistant/cs";
import { csTable } from "../table/cs";

/**
 * Czech (`cs`) label preset.
 *
 * @public
 */
export const cs: Required<TableLabels> = {
  ...csTable,
  ...csAssistant,
};
