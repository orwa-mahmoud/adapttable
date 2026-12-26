/** What a table without a layout feature was given for its columns. */
import { missingFeature } from "@adapttable/core/binding";
import { toValue } from "vue";

import type { ColumnLayoutOptions } from "../columns/columnLayout";

/**
 * The notice for the display names of a layout no feature applies. The rest of
 * such a layout has a notice of its own.
 *
 * @param options - The table's options.
 */
export function missingColumnLayout(
  options: ColumnLayoutOptions
): readonly string[] {
  const names = (toValue(options.columnLayout) ?? options.defaultColumnLayout)
    ?.names;
  return missingFeature({
    feature: "columnLayout",
    entry: "/column-layout",
    uses: {
      "the names of a column layout": Object.keys(names ?? {}),
    },
  });
}
