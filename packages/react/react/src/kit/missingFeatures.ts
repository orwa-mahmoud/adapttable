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
import {
  BULK_BAR,
  ROW_ACTIONS_LIVE,
  SELECTION_LIVE,
} from "../features/slotKeys";
import { QUERY_STRING_VIEW } from "../features/urlStateKey";
import { CARDS_BODY } from "./cardsRegion";
import { FILTERS_CONTROL } from "./filtersRegion";
import { ROW_ACTIONS } from "./rowActionsRegion";
import { ROW_CHECKBOX } from "./rowCheckboxRegion";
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

/** The options of the starting view and its address. */
interface AddressProps {
  readonly urlKey?: unknown;
  readonly urlAdapter?: unknown;
  readonly urlSync?: unknown;
  readonly source?: unknown;
  readonly defaults?: unknown;
}

/** What to say of a starting view given to a table whose source holds it. */
function unreadDefaults({ source, defaults }: AddressProps): string[] {
  return source === undefined || defaults === undefined
    ? []
    : [
        "`defaults` is not read from a table with a `source`, which holds the page, the page size and the sort: pass it to the source, `useServerData({ defaults, … })`.",
      ];
}

/**
 * Say in development that a table without `urlState()` was given an address
 * to keep its view in, and name the feature; and that a table with a `source`
 * was given the starting view its source holds.
 *
 * @param props - The table's props, as a host may still write them.
 */
export function useUrlStateWarning(props: object): void {
  const composed = useFeatureState(QUERY_STRING_VIEW) !== undefined;
  useEffect(() => {
    devWarn(() => unreadDefaults(props));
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
          // An aggregatable column's filter also names the totals it offers.
          "column.filter": flattenColumns(props.columns).leaves.some(
            (leaf) => leaf.filter && !leaf.aggregatable
          ),
        },
      })
    );
  }, [composed, props]);
}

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

/**
 * Say in development that a table was given a selection or bulk actions and
 * composes no feature of the kit that draws them.
 *
 * @param props - The table's props.
 */
export function useSelectionWarning<TRow>(props: KitTableProps<TRow>): void {
  const live = useFeatureSlotFilled(SELECTION_LIVE);
  const drawn = useFeatureSlotFilled(ROW_CHECKBOX);
  const bar = useFeatureSlotFilled(BULK_BAR);
  const selects = live && drawn;
  useEffect(() => {
    devWarn(() => [
      ...missingFeature({
        feature: "bulkActions",
        entry: "/bulk-actions",
        uses: { bulkActions: !(selects && bar) && props.bulkActions },
      }),
      ...missingFeature({
        feature: "selection",
        entry: "/selection",
        uses: selects
          ? {}
          : {
              selectedIds: props.selectedIds !== undefined,
              defaultSelectedIds: props.defaultSelectedIds,
              onSelectionChange: props.onSelectionChange,
              // The headless feature selects, and has no checkbox to draw.
              "row checkboxes": live && !props.bulkActions,
            },
      }),
    ]);
  }, [live, selects, bar, props]);
}
