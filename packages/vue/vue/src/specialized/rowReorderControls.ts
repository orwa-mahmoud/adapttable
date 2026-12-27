/** Row reordering's grip and buttons, apart from the kit's button. */
import { GRIP_ICON, isComposingKey } from "@adapttable/core/binding";
import type { VNode, VNodeChild } from "vue";

import { coreIcon } from "../layout/coreIcon";
import type { RowReorderControlSlots } from "./rowReorder";

/** The parts a kit's row reorder controls are made of. @public */
export interface RowReorderKit {
  /** Draws the kit's button with these attributes around a caption or an icon. */
  readonly button: (
    attrs: Readonly<Record<string, unknown>>,
    content: string | VNode
  ) => VNodeChild;
  /** Draws the menu that moves a row between parents. */
  readonly menu: RowReorderControlSlots["Menu"];
}

function elementOf(event: Event): HTMLElement | null {
  return event.currentTarget instanceof HTMLElement
    ? event.currentTarget
    : null;
}

/**
 * Row reorder controls drawn with a kit's own button: the six-dot grip that
 * drags or moves by key, the up and down buttons, and the move menu.
 *
 * @param kit - The kit's button and menu.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function rowReorderControls(kit: RowReorderKit): RowReorderControlSlots {
  return {
    Handle: ({ label, dragProps, onKeyDown, ...control }) =>
      kit.button(
        {
          "aria-label": label,
          "aria-pressed": control.pressed,
          "data-dragging": control.dragging ? "" : undefined,
          "data-adapttable-part": "row-reorder-handle",
          "data-adapttable-grip": "",
          class: control.className,
          disabled: control.disabled,
          draggable: dragProps.draggable,
          onDragstart: (event: DragEvent) => {
            if (event.dataTransfer)
              dragProps.onDragStart({
                dataTransfer: event.dataTransfer,
                clientY: event.clientY,
                currentTarget: elementOf(event),
                preventDefault: () => event.preventDefault(),
              });
          },
          onDragend: dragProps.onDragEnd,
          onKeydown: (event: KeyboardEvent) => {
            if (!event.defaultPrevented && !isComposingKey(event))
              onKeyDown({
                key: event.key,
                currentTarget: elementOf(event),
                preventDefault: () => event.preventDefault(),
              });
          },
        },
        coreIcon(GRIP_ICON)
      ),
    Button: ({ label, part, disabled, onClick, className }) =>
      kit.button(
        {
          "aria-label": label,
          "data-adapttable-part": part,
          class: className,
          disabled,
          onClick,
        },
        label
      ),
    Menu: kit.menu,
  };
}
