/**
 * The toolbar, drawn once for every kit.
 *
 * The binding owns what the toolbar holds and in which order: the host's
 * start slot, the search field `search()` fills, the sort choice `cards()`
 * fills, the host's toolbar content, the filters button and popover
 * `filters()` fills, the entries the composed features add
 * (saved views and columns first), add-row, the host's end slot and the
 * rows-per-page choice. A kit hands over each control and a frame that lays
 * the search and the controls out.
 */

import { pageSizeOptions } from "@adapttable/core";
import type { ComponentType, ReactElement, ReactNode } from "react";

import { FeatureSlot, useFeatureSlotFilled } from "../features/providers";
import { TOOLBAR_EXTRAS } from "../features/slotKeys";
import { SORT_CHOICE } from "./cardsRegion";
import { FILTERS_CONTROL } from "./filtersRegion";
import type { KitButtonProps } from "./primitives";
import { SEARCH_FIELD } from "./searchRegion";
import type { KitToolbarProps } from "./tableComposition";

/**
 * The rows-per-page choice.
 *
 * @public
 */
export interface KitRowsPerPageProps {
  /** The control's name. */
  readonly label: string;
  /** The page size. */
  readonly value: number;
  /** The sizes to choose from. */
  readonly options: readonly number[];
  /** Choose a size. */
  readonly onValueChange: (value: number) => void;
}

/**
 * The toolbar's regions, for a kit's frame to lay out.
 *
 * @public
 */
export interface KitToolbarFrameProps {
  /** The host's start slot. */
  readonly start: ReactNode;
  /** The search field. */
  readonly search: ReactNode;
  /** Everything after the search, in order. */
  readonly controls: ReactNode;
}

/**
 * What a kit hands {@link createToolbar}.
 *
 * @public
 */
export interface KitToolbar {
  /** Lays the search and the controls out. */
  readonly Frame: ComponentType<KitToolbarFrameProps>;
  /** The toolbar's add-row button, filled. */
  readonly Button: ComponentType<KitButtonProps>;
  /** The rows-per-page choice. */
  readonly RowsPerPage: ComponentType<KitRowsPerPageProps>;
}

/**
 * Build a kit's toolbar.
 *
 * @param kit - The kit's controls and frame.
 * @returns The toolbar component.
 *
 * @public
 */
export function createToolbar(
  kit: KitToolbar
): <TRow>(props: Readonly<KitToolbarProps<TRow>>) => ReactElement {
  const { Frame, Button, RowsPerPage } = kit;
  return function Toolbar<TRow>(
    props: Readonly<KitToolbarProps<TRow>>
  ): ReactElement {
    const { table } = props;
    const { labels, source } = table;
    const searchable =
      useFeatureSlotFilled(SEARCH_FIELD) && props.searchable !== false;
    return (
      <Frame
        start={props.toolbarSlots?.start}
        search={
          searchable ? (
            <FeatureSlot
              slot={SEARCH_FIELD}
              props={{
                table,
                placeholder: props.searchPlaceholder,
                debounceMs: props.searchDebounceMs,
              }}
            />
          ) : null
        }
        controls={
          <>
            <FeatureSlot
              slot={SORT_CHOICE}
              props={{ table, sortByOptions: props.sortByOptions }}
            />
            {props.toolbar}
            <FeatureSlot
              slot={FILTERS_CONTROL}
              props={{
                hasFilters: props.hasFilters,
                filtersMode: props.filtersMode,
                filtersOpen: props.filtersOpen,
                filters: props.filters,
                onClearFilters: props.onClearFilters,
                onCloseFilters: props.onCloseFilters,
                onToggleFilters: props.onToggleFilters,
                onFiltersTriggerPointerDown: props.onFiltersTriggerPointerDown,
                dir: props.dir,
                labels,
              }}
            />
            <FeatureSlot slot={TOOLBAR_EXTRAS} props={{ labels }} />
            {props.onAddRow && (
              <Button
                variant="filled"
                data-adapttable-part="add-row"
                onClick={props.onAddRow}
              >
                {props.addRowLabel}
              </Button>
            )}
            {props.toolbarSlots?.end}
            {props.showRowsPerPage && (
              <RowsPerPage
                label={labels.rowsPerPage}
                value={source.limit}
                options={pageSizeOptions([source.limit, source.defaultLimit])}
                onValueChange={source.setLimit}
              />
            )}
          </>
        }
      />
    );
  };
}
