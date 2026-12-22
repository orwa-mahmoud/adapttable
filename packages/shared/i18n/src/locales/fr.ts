import type { TableLabels } from "@adapttable/core";

import { frAssistant } from "../assistant/fr";
import { frTable } from "../table/fr";

/**
 * French (`fr`) label preset.
 *
 * @public
 */
export const fr: Required<TableLabels> = {
  ...frTable,
  ...frAssistant,
};
