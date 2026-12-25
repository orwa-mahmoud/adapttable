/**
 * The sort choice, drawn once for every kit: the sorted column, and on cards
 * its direction. Cards have no headers to click.
 */
import type { SortByOption } from "@adapttable/core";
import { toolbarSortOptions } from "@adapttable/core/binding";
import type { ComponentType, ReactNode } from "react";

import type { SortChoiceProps } from "./cardsRegion";
import type { KitButtonProps } from "./primitives";

/**
 * The sort-by choice on a phone.
 *
 * @public
 */
export interface KitToolbarSortProps {
  /** The control's name. */
  readonly label: string;
  /** The sorted column's key; empty while unsorted. */
  readonly value: string;
  /** The sortable columns. */
  readonly options: readonly SortByOption[];
  /** Sort by a column, or stop sorting. */
  readonly onValueChange: (value: string | undefined) => void;
}

/**
 * What a kit hands {@link createSortChoice}.
 *
 * @public
 */
export interface KitSortChoice {
  /** The sort-by choice. */
  readonly SortSelect: ComponentType<KitToolbarSortProps>;
  /** The button that turns the direction around, outlined. */
  readonly Button: ComponentType<KitButtonProps>;
}

/**
 * Build a kit's sort choice, for its `cards()` feature.
 *
 * @param kit - The kit's select and button.
 * @returns The sort choice component.
 *
 * @public
 */
export function createSortChoice({
  SortSelect,
  Button,
}: KitSortChoice): (props: Readonly<SortChoiceProps>) => ReactNode {
  return function SortChoice({ table, sortByOptions }) {
    const { labels, source } = table;
    const options = toolbarSortOptions(
      sortByOptions,
      table.isMobile,
      table.sortByOptions
    );
    if (options.length === 0) return null;
    const descending = source.sortDir === "desc";
    return (
      <>
        <SortSelect
          label={labels.sortBy}
          value={source.sortBy ?? ""}
          options={options}
          onValueChange={(value) =>
            source.setSort(value, source.sortDir ?? "asc")
          }
        />
        {table.isMobile && (
          <Button
            variant="outlined"
            data-adapttable-part="sort-direction"
            disabled={!source.sortBy}
            onClick={() =>
              source.setSort(source.sortBy, descending ? "asc" : "desc")
            }
          >
            {descending ? labels.sortAscending : labels.sortDescending}
          </Button>
        )}
      </>
    );
  };
}
