/** What a table without `grouping()` was asked to group. */
import type { GroupByInput, TableSource } from "@adapttable/core";
import { devWarn, missingFeature } from "@adapttable/core/binding";
import { useEffect } from "react";

import { useFeatureSlotFilled } from "../features/providers";
import { GROUPING_LIVE } from "../features/slotKeys";

/**
 * Say in development that a table or its source asks for groups and no feature
 * draws them, and name the feature.
 *
 * @param requested - The table's `groupBy` prop.
 * @param source - The table's source.
 */
export function useGroupingWarning<TRow>(
  requested: GroupByInput | undefined,
  { groupBy, groups }: Pick<TableSource<TRow>, "groupBy" | "groups">
): void {
  const composed = useFeatureSlotFilled(GROUPING_LIVE);
  useEffect(() => {
    if (composed) return;
    devWarn(() =>
      missingFeature({
        feature: "grouping",
        entry: "/grouping",
        uses: {
          groupBy: requested === "" ? undefined : requested,
          "source.groupBy": groupBy,
          "source.groups": groups,
        },
      })
    );
  }, [composed, requested, groupBy, groups]);
}
