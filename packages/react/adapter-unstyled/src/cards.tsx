import {
  type CardsBodyProps,
  createAdapterCardsFeature,
} from "@adapttable/react/adapter";

import { useClassNames } from "./components/classNamesContext";
import { MobileCards } from "./components/MobileCards";
import { SortChoice } from "./components/SortChoice";

function Cards<TRow>({ view }: Readonly<CardsBodyProps<TRow>>) {
  return <MobileCards {...view.tableProps} classNames={useClassNames()} />;
}

/**
 * Rows as cards on a phone, drawn with native list items, and the sort choice
 * beside them. Without it the table scrolls sideways on a phone.
 *
 * @public
 */
export const cards = /* @__PURE__ */ createAdapterCardsFeature({
  Cards,
  SortChoice,
});
