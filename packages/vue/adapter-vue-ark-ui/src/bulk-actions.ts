import type { BulkAction, StaticTableFeature } from "@adapttable/vue";
import {
  BULK_ACTIONS_CONTROL,
  BulkActionsChrome,
  extendFeature,
  selectionCheckboxDraw,
  slotRender,
} from "@adapttable/vue/adapter";
import { bulkActions as bindingBulkActions } from "@adapttable/vue/features";
import { h } from "vue";

import { arkButton } from "./controls/basic";
import { arkRowCheckbox } from "./controls/checkbox";

export function bulkActions(
  actions: readonly BulkAction[]
): StaticTableFeature {
  return extendFeature(bindingBulkActions(actions), [
    selectionCheckboxDraw(arkRowCheckbox),
    slotRender(BULK_ACTIONS_CONTROL, (props) =>
      h(BulkActionsChrome, {
        ...props,
        slots: {
          Button: ({ attrs, icon, label }) => arkButton(attrs, [icon, label]),
        },
      })
    ),
  ]);
}
export type { BulkAction, BulkActionContext } from "@adapttable/vue";
