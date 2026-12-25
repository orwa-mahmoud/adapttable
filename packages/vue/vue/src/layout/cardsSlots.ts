/** The places `cards()` fills: the phone cards and the sort choice beside them. */
import type {
  SortByOption,
  SortDirection,
  TableLabels,
  TableSource,
} from "@adapttable/core";
import { featureSlotKey, rowSlotKey } from "@adapttable/core/binding";
import type { VNodeChild } from "vue";

import type { DataTableClassNames } from "../tableAdapterContracts";
import type { DataTableSurfaceSlots } from "./dataTableSurfaceChrome";
import type { TableChromeSlots } from "./tableChrome";
import type { MobileCardsModel } from "./tableModels";

/**
 * What a kit's cards are drawn from.
 *
 * @public
 */
export interface CardsBodyProps<TRow> {
  /** The rows as card models. */
  readonly model: MobileCardsModel<TRow>;
  /** The table's controls, the same ones its rows draw. */
  readonly slots: TableChromeSlots<TRow>;
  /** The host's class names. */
  readonly classNames: DataTableClassNames;
}

/**
 * What fills {@link CARDS_BODY}: one card list for any row type.
 *
 * @public
 */
export type CardsBodyDraw = <TRow>(props: CardsBodyProps<TRow>) => VNodeChild;

/**
 * The rows as cards. While a feature fills it, a phone draws the rows with it;
 * otherwise the table scrolls sideways there.
 *
 * @public
 */
export const CARDS_BODY = /* @__PURE__ */ rowSlotKey<CardsBodyDraw>(
  "cards-body",
  { single: true }
);

/** What the sort choice reads and draws with. */
export interface SortChoiceProps {
  /** The columns to sort by. */
  readonly options: readonly SortByOption[];
  /** The sorted column's key, while one is sorted. */
  readonly sortBy: string | undefined;
  /** Which way it is sorted. */
  readonly sortDir: SortDirection | undefined;
  /** Sort by a column, or stop sorting. */
  readonly setSort: TableSource<unknown>["setSort"];
  /** The table's labels. */
  readonly labels: Required<TableLabels>;
  /** The kit's select and button. */
  readonly controls: Pick<DataTableSurfaceSlots<never>, "Select" | "Button">;
  /** The host's class names. */
  readonly classNames: DataTableClassNames;
}

/** The sort choice in the toolbar, for a layout with no headers to click. */
export const SORT_CHOICE = /* @__PURE__ */ featureSlotKey<SortChoiceProps>(
  "sort-choice",
  { single: true }
);
