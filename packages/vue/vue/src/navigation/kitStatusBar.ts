/** The status bar every kit draws, around the kit's own text. */
import { type CSSProperties, defineComponent, h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type { DataTableClassNames } from "../tableAdapterContracts";
import {
  StatusBarChrome,
  type StatusBarChromeProps,
  type StatusBarSlots,
} from "./navigationChrome";

/**
 * Build a kit's status bar component.
 *
 * @param name - The component's name.
 * @param useSlots - Makes the bar's slots, once, in the component's setup.
 * @returns The component.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitStatusBar(
  name: string,
  useSlots: () => StatusBarSlots
) {
  return defineComponent(
    (props: Omit<StatusBarChromeProps, "slots">) => {
      const slots = useSlots();
      return () => StatusBarChrome({ ...props, slots });
    },
    {
      name,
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
}

/**
 * The slots of a status bar whose readings are the kit's own text elements,
 * with the selection's figures in a region that is announced.
 *
 * @param names - The table's class names.
 * @param text - Draws a reading; `stat` is one of the selection's figures.
 * @param style - The bar's own style, for a kit without a stylesheet.
 * @returns The bar's slots.
 *
 * @public
 */
export function statusTextSlots(
  names: () => DataTableClassNames,
  text: (attrs: Attrs, content: string, stat: boolean) => VNodeChild,
  style?: CSSProperties
): StatusBarSlots {
  return {
    Bar: (control) =>
      h(
        "div",
        {
          "data-adapttable-part": "status-bar",
          class: control.className,
          style,
        },
        [
          ...control.items.map((item) =>
            text(
              {
                key: item.key,
                "data-adapttable-part": "status-item",
                "data-status": item.key,
                "data-appearance": item.appearance,
                class: names().statusItem,
              },
              item.text,
              false
            )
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
            class: names().selectionStats,
          },
          control.parts.map((item) =>
            text(
              { key: item.key, "data-adapttable-part": "selection-stat" },
              item.text,
              true
            )
          )
        ),
    },
  };
}

/**
 * The slots of a status bar drawn with a library's element factory, announced
 * as a whole.
 *
 * @param names - The table's class names.
 * @param element - Draws an element of the library with its children.
 * @param prefix - What the kit's own class names start with.
 * @returns The bar's slots.
 *
 * @public
 */
export function statusElementSlots(
  names: () => DataTableClassNames,
  element: (
    tag: "div" | "span",
    attrs: Attrs,
    children: () => VNodeChild[]
  ) => VNodeChild,
  prefix: string
): StatusBarSlots {
  return {
    stats: {
      Stats: (control) =>
        element(
          "span",
          {
            "data-adapttable-part": "selection-stats",
            class: [
              `${prefix}-selection-stats`,
              names().selectionStats,
              control.className,
            ],
          },
          () =>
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
            )
        ),
    },
    Bar: (control) =>
      element(
        "div",
        {
          role: "status",
          "aria-live": "polite",
          "data-adapttable-part": "status-bar",
          class: [`${prefix}-status-bar`, names().statusBar, control.className],
        },
        () => [
          ...control.items.map((item) =>
            h(
              "span",
              {
                key: item.key,
                "data-adapttable-part": "status-item",
                "data-kind": item.key,
                "data-appearance": item.appearance,
                class: names().statusItem,
              },
              item.text
            )
          ),
          control.stats,
        ]
      ),
  };
}
