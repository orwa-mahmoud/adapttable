/** What a table without `cards()` was given for its cards. */
import {
  devWarn,
  missingFeature,
  showsCards,
  VIEWS_STATE,
} from "@adapttable/core/binding";
import { useEffect } from "react";

import { flattenColumns } from "../columns/flattenColumnTree";
import { useFeatureSlotFilled, useFeatureState } from "../features/providers";
import { CARDS_BODY } from "./cardsRegion";
import type { KitTableProps } from "./tableComposition";

/**
 * Say in development that a table without `cards()` was given options only the
 * cards read, and name the feature.
 *
 * @param props - The table's props.
 */
export function useCardsWarning<TRow>(props: KitTableProps<TRow>): void {
  const composed = useFeatureSlotFilled(CARDS_BODY);
  const cardsMode = showsCards(useFeatureState(VIEWS_STATE));
  useEffect(() => {
    if (composed) return;
    devWarn(() => {
      const { leaves } = flattenColumns(props.columns);
      return missingFeature({
        feature: "cards",
        entry: "/cards",
        uses: {
          renderCard: props.renderCard,
          mobileBreakpoint: props.mobileBreakpoint,
          forceMobile: props.forceMobile,
          sortByOptions: props.sortByOptions,
          "column.mobileLabel": leaves.some((leaf) => leaf.mobileLabel),
          "column.hideOnMobile": leaves.some((leaf) => leaf.hideOnMobile),
          'views: "cards"': cardsMode,
        },
      });
    });
  }, [composed, cardsMode, props]);
}
