import {
  type SelectionStatsSlots,
  StatusBarChrome,
  type StatusBarChromeProps,
  type StatusBarSlots,
} from "@adapttable/vue/adapter";
import { ark } from "@ark-ui/vue/factory";
import { defineComponent, h } from "vue";

import { useArkClasses } from "../context";

export const ArkStatusBar = defineComponent(
  (props: Omit<StatusBarChromeProps, "slots">) => {
    const names = useArkClasses();
    const stats: SelectionStatsSlots = {
      Stats: (control) =>
        h(
          ark.span,
          {
            "data-adapttable-part": "selection-stats",
            class: [
              "adapttable-ark-ui-selection-stats",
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
          ark.div,
          {
            role: "status",
            "aria-live": "polite",
            "data-adapttable-part": "status-bar",
            class: [
              "adapttable-ark-ui-status-bar",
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
    name: "ArkStatusBar",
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
