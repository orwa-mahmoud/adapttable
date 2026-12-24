import {
  extendFeature,
  GROUP_ROW,
  GroupRowChrome,
  slotRender,
  touchTarget,
} from "@adapttable/vue/adapter";
import {
  grouping as bindingGrouping,
  type GroupingExtras,
} from "@adapttable/vue/features";
import { h, type MaybeRefOrGetter } from "vue";

import NuxtButton from "./controls/NuxtButton.vue";
import { nuxtSelection } from "./controls/selection";

/** The binding owns grouping; Nuxt supplies every interactive control. @public */
export const grouping = (<TRow>(
  groupBy: MaybeRefOrGetter<string | readonly string[]>,
  extras?: GroupingExtras<TRow>
) =>
  extendFeature(bindingGrouping<TRow>(groupBy, extras), [
    slotRender(GROUP_ROW, (props) =>
      GroupRowChrome({
        ...props,
        slots: {
          Button: ({ attrs, content, expanded }) => {
            const glyph = expanded ? "−" : "+";
            return h(NuxtButton, { attrs }, () =>
              expanded === undefined
                ? content
                : h("span", { "aria-hidden": true }, glyph)
            );
          },
          Checkbox: (control) =>
            props.mobile
              ? touchTarget(nuxtSelection(control))
              : nuxtSelection(control),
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
