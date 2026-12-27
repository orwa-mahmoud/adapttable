/** What a table without `grouping()` was asked to group. */
import type { TableSource } from "@adapttable/core";
import { missingFeature } from "@adapttable/core/binding";

/**
 * The notice for a source that asks for groups, or brings them.
 *
 * @param source - The table's source.
 */
export function missingGrouping<TRow>({
  groupBy,
  groups,
}: Pick<TableSource<TRow>, "groupBy" | "groups">): readonly string[] {
  return missingFeature({
    feature: "grouping",
    entry: "/grouping",
    uses: { "source.groupBy": groupBy, "source.groups": groups },
  });
}
