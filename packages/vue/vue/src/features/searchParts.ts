/**
 * What the search field brings to a table: the live text with its delay and
 * its flush on blur, and the field's attributes.
 *
 * `search()` carries {@link useSearchField} in its patch. A table that
 * composes no search field never reaches it.
 */
import {
  SEARCH_DEBOUNCE_MS,
  searchInputAttributes,
} from "@adapttable/core/binding";

import {
  type SearchInput,
  type SearchInputOptions,
  useSearchInput,
} from "../searchInput";

/** The field's text, and the attributes of the field that shows it. */
export interface SearchField extends SearchInput {
  /** The field's attributes for a text, the table's labels and a setter. */
  readonly attributes: typeof searchInputAttributes;
}

/** What a search field reads and writes; the delay has a default. */
export interface SearchFieldOptions extends Omit<
  SearchInputOptions,
  "delayMs"
> {
  /** The host's delay, if it set one. */
  readonly delayMs: () => number | undefined;
}

/** Keep a search field's text over the table's committed search. */
export function useSearchField(options: SearchFieldOptions): SearchField {
  return {
    ...useSearchInput({
      ...options,
      delayMs: () => options.delayMs() ?? SEARCH_DEBOUNCE_MS,
    }),
    attributes: searchInputAttributes,
  };
}
