import type { Attrs } from "@adapttable/vue";
import {
  StatusBarChrome,
  type StatusBarChromeProps,
} from "@adapttable/vue/adapter";
import { defineComponent, h, type VNode } from "vue";

import { useClassNames } from "../classNamesContext";

/**
 * BootstrapVue Next has no text component; a status reading is a span with
 * Bootstrap's own text utilities.
 */
function textItem(
  item: { readonly key: string; readonly text: string },
  attrs: Attrs
): VNode {
  return h(
    "span",
    { ...attrs, class: ["text-body-secondary", attrs.class], key: item.key },
    item.text
  );
}

export const BvnStatusBar = defineComponent(
  (props: Omit<StatusBarChromeProps, "slots">) => {
    const names = useClassNames();
    return () =>
      StatusBarChrome({
        ...props,
        slots: {
          Bar: (control) =>
            h(
              "div",
              {
                "data-adapttable-part": "status-bar",
                class: control.className,
              },
              [
                ...control.items.map((item) =>
                  textItem(item, {
                    "data-adapttable-part": "status-item",
                    "data-status": item.key,
                    "data-appearance": item.appearance,
                    class: names.value.statusItem,
                  })
                ),
                control.stats,
              ]
            ),
          stats: {
            Stats: (control) =>
              h(
                "output",
                {
                  role: "status",
                  "aria-live": "polite",
                  "aria-atomic": "true",
                  "data-adapttable-part": "selection-stats",
                  class: names.value.selectionStats,
                },
                control.parts.map((item) =>
                  textItem(item, {
                    "data-adapttable-part": "selection-stat",
                  })
                )
              ),
          },
        },
      });
  },
  {
    name: "BvnStatusBar",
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
