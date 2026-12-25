/** What a table without `search()` was given for its search field. */
import { missingFeature } from "@adapttable/core/binding";
import { toValue } from "vue";

import type { UseDataTableShellOptions } from "../shell/shellContract";

/**
 * The notice for options only the search field reads.
 *
 * @param options - The table's options.
 */
export function missingSearch<TRow>(
  options: UseDataTableShellOptions<TRow>
): readonly string[] {
  const start = toValue(options.defaults)?.search;
  return missingFeature({
    feature: "search",
    entry: "/search",
    uses: {
      searchDebounceMs: options.searchDebounceMs,
      searchPlaceholder: toValue(options.searchPlaceholder),
      "defaults.search": start === "" ? undefined : start,
    },
  });
}
