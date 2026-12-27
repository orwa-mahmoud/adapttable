import { createAdapterSelectionFeature } from "@adapttable/react/adapter";

import { Checkbox } from "./components/kitPrimitives";

/**
 * Let rows be selected, with Chakra's checkboxes.
 *
 * @public
 */
export const selection =
  /* @__PURE__ */ createAdapterSelectionFeature(Checkbox);
