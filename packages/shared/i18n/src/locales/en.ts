import { type TableLabels } from "@adapttable/core";
import { defaultLabels, VIEW_MODE_LABELS } from "@adapttable/core/binding";

/**
 * English (`en`) label preset.
 *
 * @public
 */
export const en: Required<TableLabels> = {
  ...defaultLabels,
  ...VIEW_MODE_LABELS,
};
