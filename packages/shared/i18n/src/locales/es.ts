import type { TableLabels } from "@adapttable/core";

import { esAssistant } from "../assistant/es";
import { esTable } from "../table/es";

/**
 * Spanish (`es`) label preset.
 *
 * @public
 */
export const es: Required<TableLabels> = {
  ...esTable,
  ...esAssistant,
};
