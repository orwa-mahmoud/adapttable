import { createAdapterSelectionFeature } from "@adapttable/react/adapter";

import { Checkbox, ROW_SELECTION_PROVIDER } from "./rowSelectionFeature";

/**
 * Let rows be selected, with antd's checkboxes.
 *
 * @public
 */
export const selection = /* @__PURE__ */ createAdapterSelectionFeature(
  Checkbox,
  ROW_SELECTION_PROVIDER
);
