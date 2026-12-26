import { createAdapterBulkActionsFeature } from "@adapttable/react/adapter";

import { BulkBar } from "./components/BulkActionBar";
import { Checkbox, ROW_SELECTION_PROVIDER } from "./rowSelectionFeature";

/**
 * Actions that run against the selected rows, with antd's checkboxes and bar.
 *
 * @public
 */
export const bulkActions = /* @__PURE__ */ createAdapterBulkActionsFeature({
  Checkbox,
  BulkBar,
  provider: ROW_SELECTION_PROVIDER,
});
