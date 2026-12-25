/** What a table was given for a feature it does not compose. */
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
import { FILTERS_CONTROL } from "./filtersRegion";
import { SEARCH_FIELD } from "./searchRegion";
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

/**
 * Say in development that a table without `search()` was given options only
 * the search field reads, and name the feature.
 *
 * @param props - The table's props.
 */
export function useSearchWarning<TRow>(props: KitTableProps<TRow>): void {
  const composed = useFeatureSlotFilled(SEARCH_FIELD);
  useEffect(() => {
    if (composed) return;
    devWarn(() =>
      missingFeature({
        feature: "search",
        entry: "/search",
        uses: {
          searchable: props.searchable,
          searchPlaceholder: props.searchPlaceholder,
          searchDebounceMs: props.searchDebounceMs,
          "defaults.search": props.defaults?.search,
        },
      })
    );
  }, [composed, props]);
}

/**
 * Say in development that a table without the kit's `filters()` was given
 * filters, and name the feature.
 *
 * @param props - The table's props.
 */
export function useFiltersWarning<TRow>(props: KitTableProps<TRow>): void {
  const composed = useFeatureSlotFilled(FILTERS_CONTROL);
  useEffect(() => {
    if (composed) return;
    devWarn(() =>
      missingFeature({
        feature: "filters",
        entry: "/filters",
        uses: {
          filters: props.filters,
          "column.filter": flattenColumns(props.columns).leaves.some(
            (leaf) => leaf.filter
          ),
        },
      })
    );
  }, [composed, props]);
}
