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
import { ChevronDown, ChevronRight } from "@lucide/vue";
import { h, type MaybeRefOrGetter } from "vue";

import { shadcnSelectionCheckbox } from "./controls";
import { shadcnAction } from "./tableControls";

/** Only group presentation is contributed; the binding owns hierarchy and selection. @public */
export const grouping = (<TRow>(
  groupBy: MaybeRefOrGetter<string | readonly string[]>,
  extras?: GroupingExtras<TRow>
) =>
  extendFeature(bindingGrouping<TRow>(groupBy, extras), [
    slotRender(GROUP_ROW, (props) =>
      GroupRowChrome({
        ...props,
        slots: {
          Checkbox: (control) =>
            props.mobile
              ? touchTarget(shadcnSelectionCheckbox(control))
              : shadcnSelectionCheckbox(control),
          Button: ({ attrs, content, expanded }) => {
            let body = content;
            if (expanded !== undefined) {
              const icon = expanded ? ChevronDown : ChevronRight;
              const className = expanded ? "size-4" : "size-4 rtl:rotate-180";
              body = h(icon, { class: className, "aria-hidden": true });
            }
            return shadcnAction(
              {
                variant: "ghost",
                ...(expanded === undefined ? {} : { size: "icon-sm" }),
                ...attrs,
              },
              body
            );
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
