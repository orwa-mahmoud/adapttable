import type { DataTableClassNames as SharedClassNames } from "@adapttable/vue/adapter";

import type { DataTableClassNames } from "./types";

/**
 * The names a Naive UI table takes, as the object given: rows drawn with it
 * redraw when it changes. Fail explicitly rather than accepting an unreachable
 * vendor mask hook.
 */
export function naiveClassNames(
  names: SharedClassNames = {}
): DataTableClassNames {
  if (names.filtersBackdrop !== undefined)
    throw new Error(
      "AdaptTable Naive UI: filtersBackdrop is unsupported because NDrawer keeps its mask internal."
    );
  return names as DataTableClassNames;
}
