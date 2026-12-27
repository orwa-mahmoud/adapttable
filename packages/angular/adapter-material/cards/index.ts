/**
 * Phone cards — `@adapttable/angular-material/cards`.
 *
 * @packageDocumentation
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import { cardsFeature } from "@adapttable/angular/adapter";
import {
  AdaptMobileCards,
  AdaptSortChoice,
} from "@adapttable/angular-material";

/**
 * Draw the rows as cards at or below the mobile breakpoint, with a sort
 * choice in the toolbar. Without it the table scrolls sideways on a phone.
 *
 * ```ts
 * import { cards } from "@adapttable/angular-material/cards";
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
