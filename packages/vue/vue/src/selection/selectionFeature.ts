/**
 * The row selection a feature brings to a Vue table.
 *
 * A feature that selects rows carries `SELECTION_PARTS` in its patch,
 * and the table makes one selection from it however many of them it composes.
 * A table that composes none never loads it.
 */
import type { CoreFeature } from "@adapttable/core/binding";
import type { StaticTableFeature } from "@adapttable/vue";

import type { TableParts } from "../shell/tableParts";
import { SELECTION_PARTS } from "./tableSelection";

/** The option a selecting feature sets beside its own: what keeps the selection. */
export const ROW_SELECTION_OPTION = {
  selectionParts: SELECTION_PARTS,
} as const satisfies TableParts;

/**
 * A row-free feature that selects rows: `base`, bringing the row selection.
 *
 * @param base - The feature's neutral half.
 * @returns The feature.
 */
export function selectingFeature(base: CoreFeature): StaticTableFeature {
  return {
    ...base,
    apply: (input) => ({ ...base.apply?.(input), ...ROW_SELECTION_OPTION }),
  };
}
