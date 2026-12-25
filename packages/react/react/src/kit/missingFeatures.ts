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
import { QUERY_STRING_VIEW } from "../features/urlStateKey";
import { CARDS_BODY } from "./cardsRegion";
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

/** The address options `urlState()` takes the place of. */
interface AddressProps {
  readonly urlKey?: unknown;
  readonly urlAdapter?: unknown;
  readonly urlSync?: unknown;
}

/**
 * Say in development that a table without `urlState()` was given an address
 * to keep its view in, and name the feature.
 *
 * @param props - The table's props, as a host may still write them.
 */
export function useUrlStateWarning(props: object): void {
  const composed = useFeatureState(QUERY_STRING_VIEW) !== undefined;
  useEffect(() => {
    devWarn(() => {
      const { urlKey, urlAdapter, urlSync }: AddressProps = props;
      if (!composed)
        return missingFeature({
          feature: "urlState",
          entry: "/url-state",
          uses: { urlKey, urlAdapter, urlSync },
        });
      return urlKey === undefined && urlAdapter === undefined
        ? []
        : [
            "`urlKey` and `urlAdapter` are not read from the table: pass them to the feature, `urlState({ key, adapter })`.",
          ];
    });
  }, [composed, props]);
}
