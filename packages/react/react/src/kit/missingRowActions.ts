/** What a table was given for its row actions with nothing to draw them. */
import { devWarn, missingFeature } from "@adapttable/core/binding";
import { useEffect } from "react";

import { useFeatureSlotFilled } from "../features/providers";
import { ROW_ACTIONS_LIVE } from "../features/slotKeys";
import { ROW_ACTIONS } from "./rowActionsRegion";
import type { KitTableProps } from "./tableComposition";

/**
 * Say in development that a table was given row actions or row pins and
 * composes no feature of the kit that draws them.
 *
 * @param props - The table's props.
 */
export function useRowActionsWarning<TRow>(props: KitTableProps<TRow>): void {
  const live = useFeatureSlotFilled(ROW_ACTIONS_LIVE);
  const drawn = useFeatureSlotFilled(ROW_ACTIONS);
  useEffect(() => {
    if (live && drawn) return;
    devWarn(() => [
      ...missingFeature({
        feature: "rowActions",
        entry: "/row-actions",
        uses: {
          rowActions: props.rowActions,
          onAddRow: props.onAddRow,
          onDuplicateRow: props.onDuplicateRow,
          onDeleteRow: props.onDeleteRow,
          // Row pins are drawn with the same layout and renderer.
          rowActionsLayout: !drawn && props.rowActionsLayout,
          renderRowActions: !drawn && props.renderRowActions,
        },
      }),
      ...missingFeature({
        feature: "rowPinning",
        entry: "/row-pinning",
        uses: { "row pins": !drawn && props.rowPinningArmed },
      }),
    ]);
  }, [live, drawn, props]);
}
