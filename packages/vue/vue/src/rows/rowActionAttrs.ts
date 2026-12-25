/** What a row action's control is given, in a row and in its menu. */
import { h, mergeProps, type VNodeChild } from "vue";

import type { RowActionControl } from "../layout/modelChannels";
import { rowActionContent, rowActionIconOnly } from "./rowActionControls";

/**
 * The attributes of a row action's button or menu entry. A press on it is not
 * a press on the row.
 *
 * @param action - The action.
 * @param className - The host's class for it.
 * @returns The attributes, with the action's key.
 *
 * @public
 */
export function rowActionAttrs<TRow>(
  action: RowActionControl<TRow>,
  className: string | undefined
): Record<string, unknown> {
  return mergeProps(
    {
      key: action.key,
      class: className,
      onClick: (event: MouseEvent) => event.stopPropagation(),
    },
    action.attrs
  );
}

/**
 * What a menu entry shows: the action's icon, when it has one, and its label.
 *
 * @param action - The action.
 * @param className - The kit's class around an icon and its label.
 * @returns The entry's content.
 *
 * @public
 */
export function rowActionMenuContent<TRow>(
  action: RowActionControl<TRow>,
  className: string
): VNodeChild[] {
  if (!rowActionIconOnly(action)) return [action.label];
  return [
    h("span", { class: className }, [
      h("span", { "aria-hidden": "true" }, [rowActionContent(action)]),
      action.label,
    ]),
  ];
}
