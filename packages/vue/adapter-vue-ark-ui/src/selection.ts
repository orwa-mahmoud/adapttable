/**
 * Row selection — `@adapttable/vue-ark-ui/selection`.
 *
 * `selection()` lets rows be selected, with the kit's own checkbox on each
 * row, on each card and in the header.
 */
import { createAdapterSelectionFeature } from "@adapttable/vue/adapter";

import { arkRowCheckbox } from "./controls/checkbox";

/** Let rows be selected with the kit's checkbox. @public */
export const selection =
  /* @__PURE__ */ createAdapterSelectionFeature(arkRowCheckbox);
