/** The place `search()` fills: the search field in the toolbar. */
import { featureSlotKey } from "@adapttable/core/binding";

import type { Attrs } from "../attrs";
import type { DataTableClassNames } from "../tableAdapterContracts";

/**
 * What a kit's search field is drawn with.
 *
 * @public
 */
export interface SearchFieldProps {
  /** Includes native onInput; model-driven controls consume it when wiring onChange. */
  readonly attrs: Attrs;
  /** The field's name. */
  readonly label: string;
  /** What the field shows, committed or not. */
  readonly value: string;
  /** Type into the field. */
  readonly onChange: (value: string) => void;
  /** The host's class names. */
  readonly classNames: DataTableClassNames;
}

/**
 * The search field in the toolbar. While no feature fills it, the table draws
 * none.
 *
 * @public
 */
export const SEARCH_FIELD = /* @__PURE__ */ featureSlotKey<SearchFieldProps>(
  "search-field",
  { single: true }
);
