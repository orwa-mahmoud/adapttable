/**
 * Phone cards — `@adapttable/quasar/cards`.
 *
 * `cards()` draws the rows as the kit's cards on a phone, with the sort choice in
 * the toolbar. Without it the table scrolls sideways there.
 */
import { createAdapterCardsFeature } from "@adapttable/vue/adapter";

import { QuasarMobile } from "./table/mobile";

/** Draw the rows as cards on a phone. @public */
export const cards = /* @__PURE__ */ createAdapterCardsFeature(QuasarMobile);
