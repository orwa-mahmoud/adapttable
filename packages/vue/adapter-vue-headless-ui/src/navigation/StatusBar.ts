import {
  type SelectionStatsSlots,
  StatusBarChrome,
  type StatusBarChromeProps,
  type StatusBarSlots,
} from "@adapttable/vue/adapter";
import { defineComponent, h } from "vue";

import { useHeadlessClasses } from "../context";
import { HeadlessPrimitive } from "../controls/primitive";

export const HeadlessStatusBar = defineComponent(
  (props: Omit<StatusBarChromeProps, "slots">) => {
    const names = useHeadlessClasses();
    const stats: SelectionStatsSlots = {
      Stats: (control) =>
        h(
          HeadlessPrimitive,
          {
            as: "span",
            "data-adapttable-part": "selection-stats",
            class: [
              "at-headless-selection-stats",
              names.value.selectionStats,
              control.className,
            ],
          },
          {
            default: () =>
              control.parts.map((part) =>
                h(
                  "span",
                  {
                    key: part.key,
                    "data-adapttable-part": "selection-stat",
                    "data-stat": part.key,
                  },
                  part.text
                )
              ),
          }
        ),
    };
    const slots: StatusBarSlots = {
      stats,
      Bar: (control) =>
        h(
          HeadlessPrimitive,
          {
            as: "div",
            role: "status",
            "aria-live": "polite",
            "data-adapttable-part": "status-bar",
            class: [
              "at-headless-status-bar",
              names.value.statusBar,
              control.className,
            ],
          },
          {
            default: () => [
              ...control.items.map((item) =>
                h(
                  "span",
                  {
                    key: item.key,
                    "data-adapttable-part": "status-item",
                    "data-kind": item.key,
                    "data-appearance": item.appearance,
                    class: names.value.statusItem,
                  },
                  item.text
                )
              ),
              control.stats,
            ],
          }
        ),
    };
    return () => StatusBarChrome({ ...props, slots });
  },
  {
    name: "HeadlessStatusBar",
    props: [
      "enabled",
      "shown",
      "page",
      "limit",
      "total",
      "selected",
      "stats",
      "labels",
      "locale",
      "className",
      "notices",
    ],
  }
);
