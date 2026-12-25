/** The fill handle of a kit whose library has no element of its own for it. */
import { type CSSProperties, defineComponent, h, mergeProps } from "vue";

import {
  FillHandleChrome,
  type FillHandleChromeProps,
} from "./navigationChrome";

/**
 * Build a kit's fill handle: a small square on the corner of the last selected
 * cell. It is for the pointer alone; the binding fills from the keyboard too.
 *
 * @param name - The component's name.
 * @param look - The square's colour and corners, in the kit's own terms.
 * @returns The component.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitFillHandle(
  name: string,
  look: Pick<CSSProperties, "background" | "borderRadius">
) {
  return defineComponent(
    (props: Omit<FillHandleChromeProps, "slots">) => () =>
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
                h(
                  "span",
                  mergeProps(control.handleProps, {
                    "data-adapttable-part": "fill-handle",
                    title: control.label,
                    "aria-hidden": "true",
                    class: control.className,
                    style: {
                      position: "absolute",
                      insetInlineEnd: "-3px",
                      bottom: "-3px",
                      width: "8px",
                      height: "8px",
                      cursor: "crosshair",
                      ...look,
                    },
                  })
                ),
              ]
            ),
        },
      }),
    {
      name,
      props: ["focus", "windowIndex", "col", "firstRowIndex", "className"],
    }
  );
}
