import {
  coreSearch,
  mergeProps,
  searchInputAttributes,
} from "@adapttable/core/binding";
import type { ComponentType, ReactNode } from "react";

import { slotRender } from "../features/providers";
import type { StaticTableFeature } from "../features/tableFeature";
import { SEARCH_FIELD, type SearchFieldProps } from "../kit/searchRegion";
import type { SearchInputElementProps } from "../useDataTable/useDataTable";
import { useSearchInput } from "../useDataTable/useSearchInput";

/**
 * The search field: the binding's input attributes, which the kit spreads on
 * its input.
 *
 * @public
 */
export interface KitToolbarSearchProps {
  /** The input's attributes: value, type, role, name and change handler. */
  readonly input: SearchInputElementProps;
}

/**
 * The toolbar's search field, drawn with a kit's own input. The table has a
 * search field only while this feature is composed.
 *
 * @param Search - The kit's search field.
 * @returns The kit's `search`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterSearchFeature(
  Search: ComponentType<KitToolbarSearchProps>
): () => StaticTableFeature {
  function SearchField({
    table: { labels, source },
    placeholder,
    debounceMs,
  }: Readonly<SearchFieldProps>): ReactNode {
    const { value, setValue } = useSearchInput(
      source.search,
      source.setSearch,
      debounceMs
    );
    return (
      <Search
        input={mergeProps(
          searchInputAttributes(value, labels, setValue),
          placeholder ? { placeholder } : undefined
        )}
      />
    );
  }
  const renders = [
    slotRender(SEARCH_FIELD, (props) => <SearchField {...props} />),
  ];
  return () => ({ ...coreSearch(), renders });
}
