import {
  CommandPaletteChrome,
  type CommandPaletteChromeProps,
  type CommandPaletteInputProps,
  type CommandPaletteItemProps,
  type CommandPaletteSlots,
  type CommandPaletteSurfaceProps,
} from "@adapttable/react/adapter";
import { ConfigProvider, Input, Modal, theme, Typography } from "antd";
import { type CSSProperties, useContext } from "react";

import { SR_ONLY } from "./srOnly";

/** Below the top edge, where a palette is expected, not centred like a form. */
const PANEL: CSSProperties = { top: "12vh" };

/** The hidden title names the dialog and takes no room above the search box. */
const HEADER: CSSProperties = { margin: 0 };

/**
 * antd's own modal, holding core's combobox.
 *
 * The dialog is the kit's — its mask, its portal, its entrance, its surface —
 * while the input, the list and the highlight belong to core, because a
 * palette is a combobox over a listbox and no kit ships that shape. Splitting
 * it this way means the palette looks like the rest of the app and behaves
 * the same in every kit.
 *
 * Core closes the palette on Escape and on a press outside it, so the modal
 * is given neither a close button nor its own Escape.
 */
function Surface({ label, children, className }: CommandPaletteSurfaceProps) {
  const { token } = theme.useToken();
  const { getPopupContainer } = useContext(ConfigProvider.ConfigContext);
  return (
    <Modal
      open
      // The name sits on the modal's root: antd keeps its dialog element to
      // itself, and names it from the title.
      data-adapttable-part="command-palette"
      rootClassName={className}
      title={<span style={SR_ONLY}>{label}</span>}
      footer={null}
      closable={false}
      keyboard={false}
      // The shortcut opens it over an open popover and its lists too, which
      // antd layers above a modal.
      zIndex={token.zIndexPopupBase + 200}
      width={520}
      style={PANEL}
      styles={{
        header: HEADER,
        container: { padding: token.paddingXS },
      }}
      // An element already in the document: core focuses the search box as it
      // arrives, and antd's default container joins the document a step later.
      getContainer={() => getPopupContainer?.() ?? document.body}
    >
      {children}
    </Modal>
  );
}

function Input_({ inputProps }: CommandPaletteInputProps) {
  const { onChange, ref, ...rest } = inputProps;
  return (
    <Input
      {...rest}
      // antd's Input exposes an `InputRef`, not the element, so the ref
      // core hands down is attached to the DOM node underneath it.
      ref={(instance) => {
        ref(instance?.input ?? null);
      }}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    />
  );
}

function Item({ command, active, itemProps }: CommandPaletteItemProps) {
  const { token } = theme.useToken();
  return (
    <div
      {...itemProps}
      style={{
        padding: `${token.paddingXXS}px ${token.paddingXS}px`,
        borderRadius: token.borderRadiusSM,
        cursor: "pointer",
        background: active ? token.controlItemBgHover : undefined,
        opacity: command.disabled === true ? 0.5 : undefined,
      }}
    >
      {command.label}
    </div>
  );
}

function Empty({ message }: Readonly<{ message: string }>) {
  return (
    <Typography.Text type="secondary" data-adapttable-part="command-empty">
      {message}
    </Typography.Text>
  );
}

const slots: CommandPaletteSlots = { Surface, Input: Input_, Item, Empty };

/** antd-owned command palette. */
export function CommandPalette(
  props: Readonly<Omit<CommandPaletteChromeProps, "slots">>
) {
  return <CommandPaletteChrome {...props} slots={slots} />;
}
