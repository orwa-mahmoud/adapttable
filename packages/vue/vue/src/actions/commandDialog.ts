/** The dialog around a kit's command palette, apart from how the kit draws it. */
import { focusedElement } from "@adapttable/core/binding";
import { type Component, h, type VNode } from "vue";

import type { ManagedCommandPaletteSurfaceProps } from "./commandPaletteChrome";

/** Where focus goes when a command dialog closes. @public */
export interface CommandDialogOpener {
  /** Remembers what held focus as the dialog opens. */
  readonly capture: () => void;
  /** Hands focus back in place of the library, unless the table has moved on. */
  readonly restore: (event: Event) => void;
}

/**
 * Returns focus to the control that opened the command palette.
 *
 * @param props - What the binding hands the kit's palette surface.
 * @returns The listeners for the dialog's opening and closing focus.
 *
 * @public
 */
export function commandDialogOpener(
  props: Pick<ManagedCommandPaletteSurfaceProps, "getOpener" | "isCurrent">
): CommandDialogOpener {
  let opener: HTMLElement | null = null;
  return {
    capture: () => {
      const current = focusedElement();
      opener =
        props.getOpener() ?? (current instanceof HTMLElement ? current : null);
    },
    restore: (event) => {
      event.preventDefault();
      if (props.isCurrent() && opener?.isConnected) opener.focus();
    },
  };
}

/** The components of a library whose dialog mounts through a portal. @public */
export interface DialogParts {
  /** Stands behind the dialog. */
  readonly backdrop: Component;
  /** Holds what the dialog shows, and its focus. */
  readonly content: Component;
  /** Holds the dialog's `open` model. */
  readonly root: Component;
  /** Mounts the dialog where its `to` says. */
  readonly portal: Component;
  /** Names the dialog. */
  readonly title: Component;
}

/**
 * Draws a library's dialog around the command palette. The library contains
 * focus; the table decides when it closes.
 *
 * @param parts - The library's own components.
 * @param props - What the binding hands the kit's palette surface.
 * @param opener - The dialog's focus listeners.
 * @param look - The kit's class names, and the attributes only its dialog has.
 *
 * @public
 */
export function commandDialogFrame(
  parts: DialogParts,
  props: Pick<
    ManagedCommandPaletteSurfaceProps,
    "children" | "className" | "isCurrent" | "label" | "onClose" | "open"
  > & { readonly container?: HTMLElement; readonly dir: "ltr" | "rtl" },
  opener: CommandDialogOpener,
  look: {
    readonly backdropClass: string;
    readonly contentClass: string;
    readonly titleClass: string;
    readonly attrs?: Readonly<Record<string, unknown>>;
  }
): VNode {
  const content = () =>
    h(
      parts.content,
      {
        ...look.attrs,
        dir: props.dir,
        class: [look.contentClass, props.className],
        "data-adapttable-part": "command-palette",
        "aria-describedby": undefined,
        onOpenAutoFocus: opener.capture,
        onCloseAutoFocus: opener.restore,
      },
      {
        default: () => [
          h(
            parts.title,
            { class: look.titleClass },
            { default: () => props.label }
          ),
          props.children,
        ],
      }
    );
  return h(
    parts.root,
    {
      open: props.open,
      "onUpdate:open": (open: boolean) => {
        if (!open && props.isCurrent()) props.onClose();
      },
    },
    {
      default: () =>
        h(
          parts.portal,
          { to: props.container ?? "body" },
          {
            default: () => [
              h(parts.backdrop, { class: look.backdropClass }),
              content(),
            ],
          }
        ),
    }
  );
}
