/**
 * The saved-views and column-menu toolbar entries: each feature builds its
 * control's props from the finished view and the table's props, which the
 * composition publishes, so the toolbar names neither control.
 */

import type { ReactNode } from "react";

import { MobileTarget } from "../kit/mobileTarget";
import type { KitRegionProps } from "../kit/rootRegion";
import { useFeatureState } from "./featureState";
import { FeatureSlot, slotRender } from "./providers";
import { COLUMN_MENU, SAVED_VIEWS, TOOLBAR_EXTRAS } from "./slotKeys";
import { TABLE_REGION_STATE } from "./stateKeys";
import { QUERY_STRING_VIEW } from "./urlStateKey";

/** The saved-views menu, on the table's own URL backend and namespace. */
function SavedViewsRegion<TRow>({
  view,
  props,
}: KitRegionProps<TRow>): ReactNode {
  const query = useFeatureState(QUERY_STRING_VIEW);
  const savedViews = props.savedViews;
  if (!savedViews) return null;
  // Saved views capture the table's own query string, so the menu defaults to
  // it and its key; an explicit option wins.
  return (
    <MobileTarget.Provider value={view.chrome.isMobile}>
      <FeatureSlot
        slot={SAVED_VIEWS}
        props={{
          options: {
            urlAdapter: query?.adapter,
            urlKey: query?.key,
            ...savedViews,
          },
          labels: view.labels,
        }}
      />
    </MobileTarget.Provider>
  );
}

/** The column menu, wired to the table's sort, filters and layout. */
function ColumnMenuRegion<TRow>({
  view,
  props,
}: KitRegionProps<TRow>): ReactNode {
  const { chrome, source } = view;
  return (
    <FeatureSlot
      slot={COLUMN_MENU}
      props={{
        allColumns: chrome.allColumns,
        // A card has no column to size, so the menu leaves both sizes out.
        onAutoSize: view.autoSizeColumns,
        onAutoSizeColumn: chrome.isMobile ? undefined : view.autoSizeColumn,
        onSortColumn: (key, dir) => source.setSortLevels([{ key, dir }]),
        onFilterColumn: () => {
          view.setFiltersOpen(true);
        },
        onRenameColumn: props.onColumnRename
          ? chrome.columnLayout.setName
          : undefined,
        sortLevels: source.sortLevels,
        layout: chrome.columnLayout,
        labels: view.labels,
        hasRowActions: view.hasRowActions,
        hasRowReorder: view.hasRowReorder,
        groupingPanel: view.tableProps.groupingPanel,
        dir: props.dir,
      }}
    />
  );
}

/** The saved-views menu's toolbar entry. */
function SavedViewsEntry(): ReactNode {
  const region = useFeatureState(TABLE_REGION_STATE);
  return region ? <SavedViewsRegion {...region} /> : null;
}

/** The column menu's toolbar entry, above rows and cards alike. */
function ColumnMenuEntry(): ReactNode {
  const region = useFeatureState(TABLE_REGION_STATE);
  return region ? (
    <MobileTarget.Provider value={region.view.chrome.isMobile}>
      <ColumnMenuRegion {...region} />
    </MobileTarget.Provider>
  ) : null;
}

/** The toolbar entry the saved-views feature brings. */
export const SAVED_VIEWS_ENTRY = slotRender(TOOLBAR_EXTRAS, () => (
  <SavedViewsEntry />
));

/** The toolbar entry the column-menu feature brings. */
export const COLUMN_MENU_ENTRY = slotRender(TOOLBAR_EXTRAS, () => (
  <ColumnMenuEntry />
));
