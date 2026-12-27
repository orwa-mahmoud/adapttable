import {
  extendFeature,
  GroupRowChrome,
  slotRender,
} from "@adapttable/vue/adapter";
import {
  grouping as bindingGrouping,
  type GroupingExtras,
} from "@adapttable/vue/features";
import { h, type MaybeRefOrGetter } from "vue";

import { elementButton } from "./controls/button";
import { elementSelectionCheckbox } from "./controls/checkbox";
import { ELEMENT_GROUP_ROW } from "./elementHierarchyControlSlots";

/** Element Plus group paint is loaded only with the grouping contribution. @public */
export const grouping = (<TRow>(
  groupBy: MaybeRefOrGetter<string | readonly string[]>,
  extras?: GroupingExtras<TRow>
) =>
  extendFeature(bindingGrouping<TRow>(groupBy, extras), [
    slotRender(ELEMENT_GROUP_ROW, (props) =>
      GroupRowChrome({
        ...props,
        slots: {
          Button: ({ attrs, content, expanded }) => {
            const icon = expanded ? "−" : "+";
            return elementButton(attrs, [
              expanded === undefined
                ? content
                : h("span", { "aria-hidden": "true" }, icon),
            ]);
          },
          Checkbox: (control) => elementSelectionCheckbox(control),
        },
      })
    ),
  ])) as typeof bindingGrouping;
export type {
  GroupCollapseOptions,
  GroupNode,
  GroupSort,
} from "@adapttable/vue";
export {
  useGroupCollapse,
  useGroupCollapseUrlState,
  useGroupPaging,
} from "@adapttable/vue";
export type {
  GroupingExtras,
  StaticGroupingExtras,
} from "@adapttable/vue/features";
