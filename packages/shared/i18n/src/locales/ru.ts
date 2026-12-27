import type { TableLabels } from "@adapttable/core";

import { ruAssistant } from "../assistant/ru";
import { ruTable } from "../table/ru";

/**
 * Russian (`ru`) label preset.
 *
 * @public
 */
export const ru: Required<TableLabels> = {
  ...ruTable,
  ...ruAssistant,
};
