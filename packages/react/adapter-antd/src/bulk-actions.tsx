import {
  BULK_BAR,
  extendFeature,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  type BulkAction,
  bulkActions as core,
} from "@adapttable/react/features";

import { BulkBar } from "./components/BulkActionBar";

function BulkSlot(props: Parameters<typeof BulkBar>[0]) {
  return <BulkBar {...props} />;
}

const DRAWS = [
  /* @__PURE__ */ slotRender(BULK_BAR, (props) => <BulkSlot {...props} />),
];

/**
 * Actions that run against the selected rows, drawn with Ant Design's own bar.
 *
 * Concatenate onto the core live render — replacing `renders` would drop
 * `SELECTION_LIVE`.
 *
 * @public
 */
export function bulkActions(
  actions: readonly BulkAction[]
): StaticTableFeature {
  return extendFeature(core(actions), DRAWS);
}
