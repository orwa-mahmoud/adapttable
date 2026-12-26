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

import QuasarButton from "./controls/QuasarButton.vue";
import QuasarCheckbox from "./controls/QuasarCheckbox.vue";

/** Group state and structure stay in the binding; controls use the active kit. @public */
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
            return h(
              QuasarButton,
              { attrs },
              {
                default: () =>
                  expanded === undefined
                    ? content
                    : h("span", { "aria-hidden": "true" }, glyph),
              }
            );
          },
          Checkbox: (control) =>
            h(QuasarCheckbox, {
              control: { ...control, onChange: control.onToggle },
            }),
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
