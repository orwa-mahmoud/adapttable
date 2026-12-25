import {
  BULK_BAR,
  createAdapterFeature,
  slotRender,
} from "@adapttable/react/adapter";
import { bulkActions as core } from "@adapttable/react/features";

import { BulkBar } from "./components/BulkActionBar";

/**
 * Actions that run against the selected rows, drawn with Ant Design's own bar.
 *
 * @public
 */
export const bulkActions = /* @__PURE__ */ createAdapterFeature(
  core,
  /* @__PURE__ */ slotRender(BULK_BAR, (props) => <BulkBar {...props} />)
);
