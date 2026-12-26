/**
 * The code features bring to a table, carried in their patches beside the
 * options a host sets. It is the binding's own: the public patch type does not
 * name it, and the table reads it through {@link partsOf}.
 */
import type { CardParts } from "../features/cardParts";
import type { useSearchField } from "../features/searchParts";
import type { tableAddress } from "../features/urlState";
import type { useFilterTier } from "../filters/filterTier";
import type {
  ColumnGroupToggleDraw,
  HeaderGroupsDraw,
} from "../layout/headerRows";
import type { statusFigures } from "../navigation/statusFigures";
import type { SelectionParts } from "../selection/tableSelection";
import type { createUrlViewStores } from "../url/movableViewStores";
import type { ResolvedTableOptions } from "./shellContract";

/** The parts, each absent until a feature that needs it is composed. */
export interface TableParts {
  /** Set by a column-groups feature: what draws the headers over groups. */
  readonly headerGroups?: HeaderGroupsDraw;
  /** Set by `collapsibleColumnGroups()`: the kit's group toggle. */
  readonly columnGroupToggle?: ColumnGroupToggleDraw;
  /** Set by `cards()`: what draws the rows as cards. */
  readonly cardParts?: CardParts;
  /** Set by `urlState()`: finds the adapter the table writes to. */
  readonly tableAddress?: typeof tableAddress;
  /** Set by `urlState()` and `savedViews()`: the stores over a query string. */
  readonly viewStores?: typeof createUrlViewStores;
  /** Set by `search()`: what keeps the search field's text. */
  readonly searchModel?: typeof useSearchField;
  /** Set by `selection()` and `bulkActions()`: what selects rows. */
  readonly selectionParts?: SelectionParts;
  /** Set by a feature with a filter engine: the filter half of the data. */
  readonly filterTier?: typeof useFilterTier;
  /** Set by a feature with a status strip: what the strip prints. */
  readonly statusFigures?: typeof statusFigures;
}

/**
 * The parts among a table's resolved options.
 *
 * @param options - The resolved options, the features' patches included.
 * @returns The same object, read as the parts it carries.
 */
export const partsOf = <TRow>(
  options: ResolvedTableOptions<TRow>
): TableParts => options as TableParts;
