/** The places `cards()` fills: the phone cards and the sort choice beside them. */
import type { SortByOption } from "@adapttable/core";
import { featureSlotKey, rowSlotKey } from "@adapttable/core/binding";
import type { ReactNode } from "react";

import type { DataTableShellResult } from "../shell/shellContract";
import type { KitTableProps, KitToolbarProps } from "./tableComposition";

/**
 * What a kit's cards are drawn from: the finished view and the table's props.
 *
 * @public
 */
export interface CardsBodyProps<TRow> {
  /** The finished shell. */
  readonly view: DataTableShellResult<TRow>;
  /** The table's props. */
  readonly props: KitTableProps<TRow>;
}

/**
 * What fills {@link CARDS_BODY}: one card list for any row type.
 *
 * @public
 */
export type CardsBodyDraw = <TRow>(props: CardsBodyProps<TRow>) => ReactNode;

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

/**
 * What the sort choice reads.
 *
 * @public
 */
export interface SortChoiceProps {
  /** The table's own state: its source, labels and layout. */
  readonly table: Pick<
    KitToolbarProps<unknown>["table"],
    "isMobile" | "labels" | "source" | "sortByOptions"
  >;
  /** The host's options, which show the choice at every width. */
  readonly sortByOptions?: readonly SortByOption[];
}

/**
 * The sort choice in the toolbar, for a layout with no headers to click.
 *
 * @public
 */
export const SORT_CHOICE = /* @__PURE__ */ featureSlotKey<SortChoiceProps>(
  "sort-choice",
  { single: true }
);
