/** The command palette every kit composes, drawn with the kit's own controls. */
import { defineComponent, h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import {
  CommandPaletteChrome,
  type CommandPaletteSlots,
} from "./commandPaletteChrome";
import type { ActionPresentation, CommandPaletteModel } from "./contracts";

/** What a kit draws its command palette with. @public */
export interface KitCommandPaletteParts {
  /**
   * Makes the palette's slots, once, in the component's setup; read the props
   * when a slot draws.
   */
  readonly useSlots: (props: ActionPresentation) => CommandPaletteSlots;
  /** Draws the toolbar button that opens the palette. */
  readonly button: (attrs: Attrs, label: string) => VNodeChild;
}

/**
 * Build a kit's command palette component: the button, where the table shows
 * one, and the palette.
 *
 * @param name - The component's name.
 * @param parts - The kit's own dialog, field, entry and button.
 * @returns The component.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createKitCommandPalette(
  name: string,
  parts: KitCommandPaletteParts
) {
  return defineComponent(
    (props: ActionPresentation & { readonly model: CommandPaletteModel }) => {
      const slots = parts.useSlots(props);
      return () => [
        props.model.button
          ? parts.button(
              {
                type: "button",
                "data-adapttable-part": "command-palette-button",
                "aria-haspopup": "dialog",
                "aria-expanded": props.model.open,
                class: props.classNames?.commandPaletteButton,
                onClick: props.model.show,
              },
              props.labels.commandPalette
            )
          : null,
        h(CommandPaletteChrome, {
          commands: props.model.commands,
          open: props.model.open,
          onClose: props.model.close,
          labels: props.labels,
          className: props.classNames?.commandPalette,
          slots,
        }),
      ];
    },
    { name, props: ["model", "labels", "dir", "container", "classNames"] }
  );
}
