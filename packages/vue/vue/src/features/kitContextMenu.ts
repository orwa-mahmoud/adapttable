/** The right-click menu every kit composes, drawn with the kit's own entries. */
import type { Direction } from "@adapttable/core";
import { slotRender } from "@adapttable/core/binding";
import { defineComponent, h } from "vue";

import {
  ContextMenuChrome,
  type ContextMenuSlots,
} from "../actions/contextMenuChrome";
import {
  type ActionPresentation,
  CONTEXT_MENU_CONTROL,
  type ContextMenuModel,
} from "../actions/contracts";
import {
  contextMenu as bindingContextMenu,
  type ContextMenuOptions,
} from "../context-menu";
import {
  extendFeature,
  type RowTypedFactory,
  type TableFeature,
} from "./tableFeature";

type DrawnContextMenu = <TRow>(
  options?: boolean | ContextMenuOptions<TRow>
) => TableFeature<TRow>;

/** The right-click menu with a kit's surface and entries. @public */
export type ContextMenuFactory = RowTypedFactory<DrawnContextMenu>;

/**
 * A kit's own menu parts. The table's class names and its direction are read
 * when a part is drawn, so both follow the table.
 *
 * @public
 */
export type KitContextMenuSlots = (
  names: () => Readonly<Record<string, string | undefined>>,
  dir: () => Direction
) => ContextMenuSlots;

/**
 * Build a kit's `contextMenu()`.
 *
 * @param slotsOf - The kit's surface, entry and separator.
 * @returns The feature factory a table composes.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitContextMenu(
  slotsOf: KitContextMenuSlots
): ContextMenuFactory {
  const KitContextMenu = defineComponent(
    (props: ActionPresentation & { readonly model: ContextMenuModel }) => {
      const slots = slotsOf(
        () => props.classNames ?? {},
        () => props.dir
      );
      return () =>
        h(ContextMenuChrome, {
          items: props.model.items,
          at: props.model.at,
          onClose: props.model.close,
          labels: props.labels,
          className: props.classNames?.contextMenu,
          container: props.container,
          slots,
        });
    },
    {
      name: "KitContextMenu",
      props: ["model", "labels", "dir", "container", "classNames"],
    }
  );
  const draws = [
    slotRender(CONTEXT_MENU_CONTROL, (props) => h(KitContextMenu, props)),
  ];
  return ((options = true) =>
    extendFeature(
      bindingContextMenu(options),
      draws
    )) satisfies DrawnContextMenu as ContextMenuFactory;
}
