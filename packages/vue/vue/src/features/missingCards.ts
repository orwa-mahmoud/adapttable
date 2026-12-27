/** What a table without `cards()` was given for its cards. */
import { missingFeature } from "@adapttable/core/binding";
import { toValue } from "vue";

import type { ColumnDef } from "../columnDef";
import type { UseDataTableShellOptions } from "../shell/shellContract";

const CARDS = { feature: "cards", entry: "/cards" } as const;

/**
 * The notice for options and column settings only the cards read.
 *
 * @param options - The table's options.
 * @param columns - The table's columns.
 * @param cardsView - Whether the `views` feature asks for its cards mode.
 */
export function missingCards<TRow>(
  options: UseDataTableShellOptions<TRow>,
  columns: readonly ColumnDef<TRow>[],
  cardsView: boolean
): readonly string[] {
  return missingFeature({
    ...CARDS,
    uses: {
      mobileBreakpoint: toValue(options.mobileBreakpoint),
      forceMobile: toValue(options.forceMobile),
      sortByOptions: options.sortByOptions,
      mobileLabel: columns.some((column) => column.mobileLabel !== undefined),
      hideOnMobile: columns.some((column) => column.hideOnMobile !== undefined),
      "the cards view": cardsView,
    },
  });
}

/** The notice for a `card` slot no feature draws. */
export function missingCardSlot(slot: unknown): readonly string[] {
  return missingFeature({ ...CARDS, uses: { "the card slot": slot } });
}
