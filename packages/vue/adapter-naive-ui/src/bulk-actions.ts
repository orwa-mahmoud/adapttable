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

import { naiveActionButton } from "./actions/controls";
import { naiveCheckbox } from "./controls/checkbox";
export function bulkActions(
  actions: Parameters<typeof bindingBulkActions>[0]
): StaticTableFeature {
  return extendFeature(bindingBulkActions(actions), [
    selectionCheckboxDraw(naiveCheckbox),
    slotRender(BULK_ACTIONS_CONTROL, (props) =>
      h(BulkActionsChrome, { ...props, slots: { Button: naiveActionButton } })
    ),
  ]);
}
