import type { TableLabels } from "@adapttable/core";

import { zhTWAssistant } from "../assistant/zh-TW";
import { zhTWTable } from "../table/zh-TW";

/**
 * Traditional Chinese (`zh-TW`) label preset.
 *
 * @public
 */
export const zhTW: Required<TableLabels> = {
  ...zhTWTable,
  ...zhTWAssistant,
};
