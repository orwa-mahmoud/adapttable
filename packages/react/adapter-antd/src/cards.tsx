import { createAdapterCardsFeature } from "@adapttable/react/adapter";

import { Cards } from "./components/Cards";
import { SortChoice } from "./components/SortChoice";

/**
 * Rows as cards on a phone, drawn with Ant Design's own cards, and the sort
 * choice beside them. Without it the table scrolls sideways on a phone.
 *
 * @public
 */
export const cards = /* @__PURE__ */ createAdapterCardsFeature({
  Cards,
  SortChoice,
});
