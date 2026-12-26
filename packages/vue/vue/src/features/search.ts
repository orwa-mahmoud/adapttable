/** The toolbar's search field. */
import { coreSearch, slotRender } from "@adapttable/core/binding";
import type { VNodeChild } from "vue";

import { SEARCH_FIELD, type SearchFieldProps } from "../layout/searchSlot";
import type { TableParts } from "../shell/tableParts";
import { useSearchField } from "./searchParts";
import type { StaticTableFeature } from "./tableFeature";

/**
 * The search field, drawn with a kit's own input. The table draws a field
 * only while this feature is composed.
 *
 * @param draw - Draws the kit's field.
 * @returns The kit's `search`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterSearchFeature(
  draw: (props: SearchFieldProps) => VNodeChild
): () => StaticTableFeature {
  return () => ({
    ...coreSearch(),
    apply: () => ({ searchModel: useSearchField }) satisfies TableParts,
    renders: [slotRender(SEARCH_FIELD, draw)],
  });
}
