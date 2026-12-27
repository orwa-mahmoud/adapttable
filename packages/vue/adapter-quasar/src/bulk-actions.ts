import type { StaticTableFeature } from "@adapttable/vue";
import {
  BULK_ACTIONS_CONTROL,
  BulkActionsChrome,
  extendFeature,
  selectionCheckboxDraw,
  slotRender,
} from "@adapttable/vue/adapter";
import { bulkActions as bindingBulkActions } from "@adapttable/vue/features";

import { quasarActionButton } from "./actions/button";
import { quasarRowCheckbox } from "./controls/rowCheckbox";

export function bulkActions(
  actions: Parameters<typeof bindingBulkActions>[0]
): StaticTableFeature {
  return extendFeature(bindingBulkActions(actions), [
    selectionCheckboxDraw(quasarRowCheckbox),
    slotRender(BULK_ACTIONS_CONTROL, (props) =>
      BulkActionsChrome({ ...props, slots: { Button: quasarActionButton } })
    ),
  ]);
}
export type { BulkAction, BulkActionContext } from "@adapttable/vue";
