/** The fill handle on the last selected cell, apart from the kit's element. */
import { type FeatureRender, slotRender } from "@adapttable/core/binding";
import { h, type VNodeChild } from "vue";

import { FILL_HANDLE_CONTROL } from "./contracts";
import { FillHandleChrome } from "./navigationChrome";

/**
 * Draws the fill handle with a kit's own element.
 *
 * @param handle - Draws the element that is dragged.
 * @param className - The class the kit's stylesheet gives it.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function fillHandleDraw(
  handle: (attrs: Readonly<Record<string, unknown>>) => VNodeChild,
  className: string
): FeatureRender<never, VNodeChild> {
  return slotRender(FILL_HANDLE_CONTROL, (props) =>
    FillHandleChrome({
      ...props,
      slots: {
        Handle: (control) =>
          h(
            "span",
            {
              "data-adapttable-part": "fill-handle-anchor",
              style: { position: "relative", display: "block", height: 0 },
            },
            [
              handle({
                ...control.handleProps,
                title: control.label,
                "data-adapttable-part": "fill-handle",
                class: [className, control.className],
              }),
            ]
          ),
      },
    })
  );
}
