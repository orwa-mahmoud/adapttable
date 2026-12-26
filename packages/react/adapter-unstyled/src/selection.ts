import { createAdapterSelectionFeature } from "@adapttable/react/adapter";

import { Checkbox } from "./components/RowCheckbox";

/**
 * Let rows be selected, with native checkboxes.
 *
 * @public
 */
export const selection =
  /* @__PURE__ */ createAdapterSelectionFeature(Checkbox);
