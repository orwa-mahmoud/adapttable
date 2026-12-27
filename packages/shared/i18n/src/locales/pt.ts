import type { TableLabels } from "@adapttable/core";

import { ptAssistant } from "../assistant/pt";
import { ptTable } from "../table/pt";

/**
 * Portuguese (`pt`) label preset.
 *
 * @public
 */
export const pt: Required<TableLabels> = {
  ...ptTable,
  ...ptAssistant,
};
