import { createAdapterBulkActionsFeature } from "@adapttable/react/adapter";

import { BulkActionBar } from "./components/BulkActionBar";
import { Checkbox } from "./components/RowCheckbox";

/**
 * Actions that run against the selected rows, with Mantine's checkboxes and bar.
 *
 * @public
 */
export const bulkActions = /* @__PURE__ */ createAdapterBulkActionsFeature({
  Checkbox,
  BulkBar: BulkActionBar,
});
