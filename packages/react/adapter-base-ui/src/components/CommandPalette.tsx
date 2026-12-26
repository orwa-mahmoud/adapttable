import {
  CommandPaletteChrome,
  type CommandPaletteChromeProps,
  type CommandPaletteInputProps,
  type CommandPaletteItemProps,
  type CommandPaletteSlots,
  type CommandPaletteSurfaceProps,
  OVERLAY_LAYER,
} from "@adapttable/react/adapter";
import { Dialog } from "@base-ui/react/dialog";
import type { CSSProperties } from "react";

import { ensureBaseUiDrawerStyles } from "../injectStyles";
import { Button, cx, TextField } from "../ui";
import { usePortalContainer } from "./portalContainer";

/** Near the top of the window, where a palette is looked for. */
const VIEWPORT: CSSProperties = {
  position: "fixed",
  inset: 0,
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "center",
  padding: "12vh 1rem 1rem",
};

/** The shortcut opens the palette over an open card too: its scrim covers it. */
const BACKDROP: CSSProperties = { zIndex: OVERLAY_LAYER.panel };

/**
 * The kit's own dialog, holding core's combobox.
 *
 * The dialog is the kit's — its backdrop, its portal, its entrance — while
 * the input, the list and the highlight belong to core, because a palette
 * is a combobox over a listbox and no kit ships that shape. Splitting it
 * this way means the palette looks like the rest of the app and behaves the
 * same in all nine kits.
 */
function Surface({
  label,
  onClose,
  children,
  className,
}: Readonly<CommandPaletteSurfaceProps>) {
  ensureBaseUiDrawerStyles();
  const portalContainer = usePortalContainer();
  return (
    <Dialog.Root
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal container={portalContainer}>
        <Dialog.Backdrop
          className="adapttable-drawer-backdrop"
          style={BACKDROP}
        />
        <Dialog.Viewport
          className="adapttable-popup-positioner"
          style={VIEWPORT}
        >
          <Dialog.Popup
            aria-label={label}
            // Core hands the focus back before a command runs; Base UI would
            // do it a moment after, over what the command focused.
            finalFocus={false}
            className={cx("adapttable-popup", className)}
            data-adapttable-part="command-palette"
            style={{ maxWidth: 520, width: "100%", padding: "0.75rem" }}
          >
            {children}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Input_({ inputProps }: CommandPaletteInputProps) {
  const { onChange, ...rest } = inputProps;
  return (
    <TextField.Root
      {...rest}
      style={{ width: "100%" }}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    />
  );
}

function Item({ command, active, itemProps }: CommandPaletteItemProps) {
  return (
    <Button
      {...itemProps}
      variant={active ? "soft" : "ghost"}
      size="2"
      disabled={command.disabled}
      style={{ width: "100%", justifyContent: "flex-start" }}
    >
      {command.label}
    </Button>
  );
}

function Empty({ message }: Readonly<{ message: string }>) {
  return (
    <p data-adapttable-part="command-empty" style={{ opacity: 0.7 }}>
      {message}
    </p>
  );
}

const slots: CommandPaletteSlots = { Surface, Input: Input_, Item, Empty };

/** base-ui-owned command palette. */
export function CommandPalette(
  props: Readonly<Omit<CommandPaletteChromeProps, "slots">>
) {
  return <CommandPaletteChrome {...props} slots={slots} />;
}
