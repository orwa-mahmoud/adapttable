import {
  type CardsBodyProps,
  createAdapterCardsFeature,
} from "@adapttable/react/adapter";

import { MobileCards } from "./components/MobileCards";
import { SortChoice } from "./components/SortChoice";
import { useTableSize } from "./components/tableSize";

function Cards<TRow>({ view, props }: Readonly<CardsBodyProps<TRow>>) {
  return (
    <MobileCards
      {...view.tableProps}
      size={useTableSize(view.density)}
      className={props.classNames?.card}
    />
  );
}

/**
 * Rows as cards on a phone, drawn with Chakra UI's own cards, and the sort choice
 * beside them. Without it the table scrolls sideways on a phone.
 *
 * @public
 */
export const cards = /* @__PURE__ */ createAdapterCardsFeature({
  Cards,
  SortChoice,
});
