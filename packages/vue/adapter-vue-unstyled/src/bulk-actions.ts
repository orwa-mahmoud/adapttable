import { type StaticTableFeature } from "@adapttable/vue";
import {
  BULK_ACTIONS_CONTROL,
  BulkActionsChrome,
  extendFeature,
  selectionCheckboxDraw,
  slotRender,
} from "@adapttable/vue/adapter";
import { bulkActions as bindingBulkActions } from "@adapttable/vue/features";
import { h } from "vue";

import { nativeActionButton } from "./actions/nativeControls";
import { nativeRowCheckbox } from "./nativeCheckbox";
export function bulkActions(
  actions: Parameters<typeof bindingBulkActions>[0]
): StaticTableFeature {
  return extendFeature(bindingBulkActions(actions), [
    selectionCheckboxDraw(nativeRowCheckbox),
    slotRender(BULK_ACTIONS_CONTROL, (props) =>
      h(BulkActionsChrome, { ...props, slots: { Button: nativeActionButton } })
    ),
  ]);
}
