import {
  extendFeature,
  GroupRowChrome,
  slotRender,
  touchTarget,
} from "@adapttable/vue/adapter";
import {
  grouping as bindingGrouping,
  type GroupingExtras,
} from "@adapttable/vue/features";
import { h, type MaybeRefOrGetter } from "vue";

import { nativeCheckbox } from "./nativeCheckbox";
import { NATIVE_GROUP_ROW } from "./nativeHierarchyControlSlots";

/** Native group paint is loaded only with the grouping contribution. @public */
export const grouping = (<TRow>(
  groupBy: MaybeRefOrGetter<string | readonly string[]>,
  extras?: GroupingExtras<TRow>
) =>
  extendFeature(bindingGrouping<TRow>(groupBy, extras), [
    slotRender(NATIVE_GROUP_ROW, (props) =>
      GroupRowChrome({
        ...props,
        slots: {
          Button: ({ attrs, content, expanded }) => {
            const icon = expanded ? "−" : "+";
            return h("button", attrs, [
              expanded === undefined
                ? content
                : h("span", { "aria-hidden": "true" }, icon),
            ]);
          },
          Checkbox: ({ attrs }) =>
            props.mobile
              ? touchTarget(nativeCheckbox(attrs))
              : nativeCheckbox(attrs),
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
