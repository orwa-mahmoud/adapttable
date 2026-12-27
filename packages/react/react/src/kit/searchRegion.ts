/** The place `search()` fills: the search field in the toolbar. */
import { featureSlotKey } from "@adapttable/core/binding";

import type { KitToolbarProps } from "./tableComposition";

/**
 * What the search field reads.
 *
 * @public
 */
export interface SearchFieldProps {
  /** The table's own state: its source and labels. */
  readonly table: Pick<KitToolbarProps<unknown>["table"], "labels" | "source">;
  /** The host's placeholder, in place of the label. */
  readonly placeholder?: string;
  /** How long typing rests before the table searches, in milliseconds. */
  readonly debounceMs?: number;
}

/**
 * The search field. Without a feature that fills it the toolbar has none.
 *
 * @public
 */
export const SEARCH_FIELD = /* @__PURE__ */ featureSlotKey<SearchFieldProps>(
  "search-field",
  { single: true }
);
