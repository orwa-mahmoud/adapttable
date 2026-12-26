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
import { type MaybeRefOrGetter } from "vue";

import { naiveButton } from "./controls/button";
import { naiveCheckbox } from "./controls/checkbox";
import { naiveGlyph } from "./controls/glyph";

/** The shared group-row chrome owns hierarchy, selection, paging and aggregates. @public */
export const grouping = (<TRow>(
  groupBy: MaybeRefOrGetter<string | readonly string[]>,
  extras?: GroupingExtras<TRow>
) =>
  extendFeature(bindingGrouping<TRow>(groupBy, extras), [
    slotRender(GROUP_ROW, (props) =>
      GroupRowChrome({
        ...props,
        slots: {
          Button: ({ attrs, content, expanded }) =>
            naiveButton(
              attrs,
              expanded === undefined
                ? content
                : naiveGlyph(() => (expanded ? "−" : "+")),
              { text: expanded !== undefined }
            ),
          Checkbox: naiveCheckbox,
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
