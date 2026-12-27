import type { TableLabels } from "@adapttable/core";

import { idAssistant } from "../assistant/id";
import { idTable } from "../table/id";

/**
 * Indonesian (`id`) label preset.
 *
 * @public
 */
export const id: Required<TableLabels> = {
  ...idTable,
  ...idAssistant,
};
