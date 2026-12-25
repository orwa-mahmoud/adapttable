import type { Props } from "@adapttable/core";
import { mergeProps, searchInputAttributes } from "@adapttable/core/binding";
import { useCallback } from "react";

import type {
  ActiveFilterChip,
  ChipLabelResolver,
} from "../filters/useActiveFilterChips";
import { useExtraChips } from "../filters/useExtraChips";
import { useKept } from "../hooks/useKept";
import { useSearchInput } from "./useSearchInput";
import {
  type TableCore,
  type TableCoreOptions,
  useTableCore,
} from "./useTableCore";

export type {
  CellElementProps,
  RowElementProps,
  SortButtonElementProps,
  TableElementProps,
} from "./useTableCore";
export { defaultLabels } from "@adapttable/core/binding";

const NO_LABELS: Readonly<Record<string, ChipLabelResolver>> = {};

/**
 * Options for {@link useDataTable}.
 *
 * @public
 */
export interface UseDataTableOptions<TRow> extends TableCoreOptions<TRow> {
  /** Search debounce in ms. Defaults to 300. */
  searchDebounceMs?: number;
  /** Per-filter-key chip label resolvers (drives the chip strip). */
  filterLabels?: Readonly<Record<string, ChipLabelResolver>>;
}

/**
 * Everything a headless consumer needs to render a table.
 *
 * @public
 */
export interface UseDataTableResult<TRow> extends TableCore<TRow> {
  /** Removable filter chips derived from `filterLabels` + the source. */
  filterChips: ActiveFilterChip[];
  /** Number of active filter chips (drives the Filters badge). */
  activeFilterCount: number;
  /** The controlled search input value. */
  searchValue: string;
  /** Update the search input value. */
  setSearchValue: (next: string) => void;
  /** Props for the search box. */
  getSearchInputProps: (props?: Props) => SearchInputElementProps;
}

/**
 * Props from `UseDataTableResult.getSearchInputProps`.
 *
 * @public
 */
export interface SearchInputElementProps extends Props {
  /** `search`. */
  type: string;
  /** `searchbox`. */
  role: string;
  /** Current value. */
  value: string;
  /** Placeholder text. */
  placeholder: string;
  /** The search box's accessible name. */
  "aria-label": string;
  /** Called with the new value. */
  onChange: (event: { currentTarget: { value: string } }) => void;
}

/**
 * The headless entry point. Combines a `TableSource` with columns,
 * sorting, a debounced search input, selection, and filter chips, and
 * returns derived state plus accessible prop-getters so consumers can
 * render any markup with any UI kit.
 *
 * @typeParam TRow - The row type.
 * @param options - See {@link UseDataTableOptions}.
 * @returns Derived state and prop-getters — see `UseDataTableResult`.
 *
 * @public
 */
export function useDataTable<TRow>({
  searchDebounceMs,
  filterLabels = NO_LABELS,
  ...options
}: UseDataTableOptions<TRow>): UseDataTableResult<TRow> {
  const core = useTableCore(options);
  const { labels, source } = core;
  const { value: searchValue, setValue: setSearchValue } = useSearchInput(
    source.search,
    source.setSearch,
    searchDebounceMs
  );
  const filterChips = useExtraChips({
    extra: source.extra,
    setExtra: source.setExtra,
    labels: filterLabels,
  });
  const getSearchInputProps = useCallback(
    (props?: Props) =>
      mergeProps(
        searchInputAttributes(searchValue, labels, setSearchValue),
        props
      ),
    [searchValue, setSearchValue, labels]
  );
  return useKept({
    ...core,
    filterChips,
    activeFilterCount: filterChips.length,
    searchValue,
    setSearchValue,
    getSearchInputProps,
  });
}
