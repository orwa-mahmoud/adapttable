/** What a table without `grouping()` was asked to group. */
import type { GroupByInput, TableSource } from "@adapttable/core";
import { devWarn, missingFeature } from "@adapttable/core/binding";
import { useEffect } from "react";

import { GROUPING_PANEL_STATE } from "../features/groupingPanelKey";
import { useFeatureSlotFilled, useFeatureState } from "../features/providers";
import { GROUP_HEADER_ROW, GROUPING_LIVE } from "../features/slotKeys";

/**
 * Say in development that a table or its source asks for groups and composes no
 * feature of the kit that draws them, and name the kit's entry.
 *
 * @param requested - The table's `groupBy` prop.
 * @param source - The table's source.
 */
export function useGroupingWarning<TRow>(
  requested: GroupByInput | undefined,
  { groupBy, groups }: Pick<TableSource<TRow>, "groupBy" | "groups">
): void {
  const live = useFeatureSlotFilled(GROUPING_LIVE);
  const drawn = useFeatureSlotFilled(GROUP_HEADER_ROW);
  const panel = useFeatureState(GROUPING_PANEL_STATE) !== undefined;
  useEffect(() => {
    if (live && drawn) return;
    devWarn(() =>
      missingFeature({
        feature: panel ? "groupingPanel" : "grouping",
        entry: panel ? "/grouping-panel" : "/grouping",
        uses: live
          ? // The headless feature groups, and has no header to draw.
            { "group headers": true }
          : {
              groupBy: requested === "" ? undefined : requested,
              "source.groupBy": groupBy,
              "source.groups": groups,
            },
      })
    );
  }, [live, drawn, panel, requested, groupBy, groups]);
}
