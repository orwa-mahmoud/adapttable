import {
  extendFeature,
  GROUP_ROW,
  GroupRowChrome,
  slotRender,
} from "@adapttable/vue/adapter";
import {
  grouping as bindingGrouping,
  type GroupingExtras,
} from "@adapttable/vue/features";
import { h, type MaybeRefOrGetter } from "vue";

import { headlessButton } from "./controls/basic";
import { headlessSelectionCheckbox } from "./controls/checkbox";

/** Grouped rows with this kit's group controls. @public */
export const grouping = (<TRow>(
  groupBy: MaybeRefOrGetter<string | readonly string[]>,
  extras?: GroupingExtras<TRow>
) =>
  extendFeature(bindingGrouping<TRow>(groupBy, extras), [
    slotRender(GROUP_ROW, (props) =>
      GroupRowChrome({
        ...props,
        slots: {
          Checkbox: headlessSelectionCheckbox,
          Button: ({ attrs, content, expanded }) => {
            let caption = content;
            if (expanded !== undefined)
              caption = h(
                "span",
                { "aria-hidden": true },
                expanded ? "−" : "+"
              );
            return headlessButton(attrs, caption);
          },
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
