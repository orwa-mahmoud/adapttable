import {
  type CardsBodyProps,
  createAdapterCardsFeature,
} from "@adapttable/react/adapter";

import { MobileCards } from "./components/MobileCards";
import { SortChoice } from "./components/SortChoice";

function Cards<TRow>({ view, props }: Readonly<CardsBodyProps<TRow>>) {
  return (
    <MobileCards
      {...view.tableProps}
      // MUI's card spacing follows the density, as its table's size does.
      size={view.density === "compact" ? "small" : "medium"}
      cardClassName={props.classNames?.card}
    />
  );
}

/**
 * Rows as cards on a phone, drawn with MUI's own cards, and the sort choice
 * beside them. Without it the table scrolls sideways on a phone.
 *
 * @public
 */
export const cards = /* @__PURE__ */ createAdapterCardsFeature({
  Cards,
  SortChoice,
});
