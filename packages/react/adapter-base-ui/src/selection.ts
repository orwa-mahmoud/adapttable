import { createAdapterSelectionFeature } from "@adapttable/react/adapter";

import { Checkbox } from "./components/kitPrimitives";

/**
 * Let rows be selected, with Base UI's checkboxes.
 *
 * @public
 */
export const selection =
  /* @__PURE__ */ createAdapterSelectionFeature(Checkbox);
