/**
 * Phone cards — `@adapttable/naive-ui/cards`.
 *
 * `cards()` draws the rows as the kit's cards on a phone, with the sort choice in
 * the toolbar. Without it the table scrolls sideways there.
 */
import {
  type CardsBodyProps,
  createAdapterCardsFeature,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { naiveClassNames } from "./classNames";
import { NaiveMobileCards } from "./renderers/mobile";

/** Draw the rows as cards on a phone. @public */
export const cards = /* @__PURE__ */ createAdapterCardsFeature(
  <TRow>({ model, slots, classNames }: CardsBodyProps<TRow>) =>
    h(NaiveMobileCards<TRow>, {
      model,
      controls: slots,
      classNames: naiveClassNames(classNames),
    })
);
