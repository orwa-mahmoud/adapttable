import type { Attrs } from "@adapttable/vue";
import { type TableChromeSlots } from "@adapttable/vue/adapter";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  GripVertical,
  LoaderCircle,
} from "@lucide/vue";
import { h, type VNodeChild } from "vue";

import { Button } from "./components/button";
import {
  shadcnControlAttrs,
  shadcnDangerClass,
  shadcnSelectionCheckbox,
} from "./controls";

export function shadcnAction(attrs: Attrs, content: VNodeChild): VNodeChild {
  return h(
    Button,
    {
      variant: "outline",
      type: "button",
      ...shadcnControlAttrs(attrs),
      class: [attrs.class, shadcnDangerClass(attrs)],
    },
    () => content
  );
}

/** The sign of a control that opens and closes. */
export const chevron = (expanded: boolean) =>
  h(expanded ? ChevronDown : ChevronRight, {
    class: expanded ? "size-4" : "size-4 rtl:rotate-180",
    "aria-hidden": true,
  });

/** Binding-prepared actions are rendered without introducing table state. */
export function shadcnTableControls<TRow>(): TableChromeSlots<TRow> {
  const sortIcon = (direction: "asc" | "desc" | undefined) => {
    const sorted = direction === "asc" ? ArrowUp : ArrowDown;
    return h(direction ? sorted : ArrowUpDown, {
      class: direction ? "ms-1 size-3.5" : "ms-1 size-3.5 opacity-50",
      "aria-hidden": true,
    });
  };
  return {
    SortButton: ({ attrs, content, context }) =>
      shadcnAction({ variant: "ghost", ...attrs }, [
        content,
        sortIcon(context.sortDir),
      ]),
    SelectionCheckbox: shadcnSelectionCheckbox,
    ResizeHandle: ({ attrs }) =>
      shadcnAction(
        { variant: "ghost", ...attrs },
        h(GripVertical, { class: "size-3", "aria-hidden": true })
      ),
    TreeToggle: ({ attrs, expanded, loading }) =>
      shadcnAction(
        { variant: "ghost", size: "icon-sm", ...attrs },
        loading
          ? h(LoaderCircle, {
              class: "size-4 animate-spin",
              "aria-hidden": true,
            })
          : chevron(expanded)
      ),
    RowDetailToggle: ({ attrs, expanded }) =>
      shadcnAction(
        { variant: "ghost", size: "icon-sm", ...attrs },
        chevron(expanded)
      ),
  };
}
