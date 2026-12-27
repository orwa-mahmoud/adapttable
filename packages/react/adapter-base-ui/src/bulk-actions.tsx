import { createAdapterBulkActionsFeature } from "@adapttable/react/adapter";

import { BulkBar } from "./components/BulkActionBar";
import { Checkbox } from "./components/kitPrimitives";

/**
 * Actions that run against the selected rows, with Base UI's checkboxes and bar.
 *
 * @public
 */
export const bulkActions = /* @__PURE__ */ createAdapterBulkActionsFeature({
  Checkbox,
  BulkBar,
});
