/**
 * Row selection — `@adapttable/nuxt-ui/selection`.
 *
 * `selection()` lets rows be selected, with the kit's own checkbox on each
 * row, on each card and in the header.
 */
import { createAdapterSelectionFeature } from "@adapttable/vue/adapter";

import { nuxtRowCheckbox } from "./controls/selection";

/** Let rows be selected with the kit's checkbox. @public */
export const selection =
  /* @__PURE__ */ createAdapterSelectionFeature(nuxtRowCheckbox);
