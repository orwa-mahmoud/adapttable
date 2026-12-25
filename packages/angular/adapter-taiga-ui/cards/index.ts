/**
 * Phone cards — `@adapttable/taiga-ui/cards`.
 *
 * @packageDocumentation
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { cardsFeature } from "@adapttable/angular/adapter";
import { AdaptMobileCards, AdaptSortChoice } from "@adapttable/taiga-ui";

/**
 * Draw the rows as cards at or below the mobile breakpoint, with a sort
 * choice in the toolbar. Without it the table scrolls sideways on a phone.
 *
 * ```ts
 * import { cards } from "@adapttable/taiga-ui/cards";
 *
 * readonly features = [cards()];
 * ```
 *
 * @returns The feature.
 *
 * @public
 */
export function cards(): AdaptTableFeature {
  return cardsFeature({
    list: AdaptMobileCards,
    sortChoice: AdaptSortChoice,
  });
}
