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

import { BulkActionBar } from "./components/BulkActionBar";

function BulkSlot(props: Parameters<typeof BulkActionBar>[0]) {
  return <BulkActionBar {...props} />;
}

const DRAWS = [
  /* @__PURE__ */ slotRender(BULK_BAR, (props) => <BulkSlot {...props} />),
];

/**
 * Actions that run against the selected rows, drawn with Mantine's own bar.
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
