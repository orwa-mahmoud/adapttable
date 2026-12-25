/**
 * Phone cards — `@adapttable/bootstrap-vue-next/cards`.
 *
 * `cards()` draws the rows as the kit's cards on a phone, with the sort choice in
 * the toolbar. Without it the table scrolls sideways there.
 */
import {
  type CardsBodyProps,
  createAdapterCardsFeature,
  MobileCardsChrome,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { bvnCard } from "./presentation/BvnMobileCards";

/** Draw the rows as cards on a phone. @public */
export const cards = /* @__PURE__ */ createAdapterCardsFeature(
  <TRow>(props: CardsBodyProps<TRow>) =>
    h(MobileCardsChrome<TRow>, { ...props, card: bvnCard })
);
