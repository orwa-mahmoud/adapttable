/** A row's actions, decided by the binding and drawn with Radix's controls. */
import {
  createRowActionButtons,
  type KitRowActionMenuProps,
  type KitRowActionProps,
} from "@adapttable/react/adapter";
import { Button, DropdownMenu, Flex, IconButton, Text } from "@radix-ui/themes";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { iconForRowAction, MoreVerticalIcon } from "../icons";
import { radixColor, useAccentColor } from "./accent";
import { keepTakenFocus, pointerWhileOpen } from "./keepTakenFocus";
import { usePortalContainer } from "./portalContainer";
import { Tooltip } from "./primitives";

const targetOf = (size: number | undefined) => ({
  minWidth: size,
  minHeight: size,
});

/** One action: a glyph or a caption, explaining itself in a tooltip. */
function Action({
  label,
  icon,
  color,
  disabled,
  reason,
  minTargetSize,
  onClick,
}: Readonly<KitRowActionProps>) {
  const accent = useAccentColor();
  const tone = radixColor(color) ?? accent;
  const shared = {
    size: "1",
    variant: "ghost",
    disabled,
    // A disabled button opens no tooltip: the browser's own title says why.
    title: reason,
    style: targetOf(minTargetSize),
    "data-adapttable-part": "action-button",
    onClick,
  } as const;
  return (
    <Tooltip label={label} disabled={reason !== undefined}>
      {icon ? (
        <IconButton {...shared} color={tone ?? "gray"} aria-label={label}>
          {icon}
        </IconButton>
      ) : (
        <Button {...shared} color={tone}>
          {label}
        </Button>
      )}
    </Tooltip>
  );
}

function Strip({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Flex gap="1" justify="end">
      {children}
    </Flex>
  );
}

function Menu({
  label,
  minTargetSize,
  items,
}: Readonly<KitRowActionMenuProps>) {
  const portalContainer = usePortalContainer();
  const accent = useAccentColor();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger>
        <IconButton
          ref={triggerRef}
          size="1"
          variant="ghost"
          color={accent ?? "gray"}
          aria-label={label}
          style={targetOf(minTargetSize)}
          data-adapttable-part="row-actions-trigger"
          onClick={(event) => event.stopPropagation()}
        >
          <MoreVerticalIcon />
        </IconButton>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        container={portalContainer}
        onCloseAutoFocus={(event) => keepTakenFocus(event, triggerRef.current)}
        data-adapttable-part="row-actions-menu"
        onClick={(event) => event.stopPropagation()}
      >
        {items.map((item) => (
          <DropdownMenu.Item
            {...pointerWhileOpen(open)}
            key={item.key}
            disabled={item.disabled}
            color={radixColor(item.color)}
            // Radix gives an item one line's height; a reason takes a second.
            style={
              item.reason
                ? { ...targetOf(item.minTargetSize), height: "auto" }
                : targetOf(item.minTargetSize)
            }
            data-adapttable-part="action-button"
            title={item.reason}
            onSelect={(event) => {
              // An open Radix menu holds on to the focus. Closed first, it
              // leaves it to whatever the action opens.
              event.preventDefault();
              flushSync(() => setOpen(false));
              item.onSelect();
            }}
          >
            {item.icon}
            {item.reason ? (
              <Flex direction="column" align="start">
                <Text>{item.label}</Text>
                <Text size="1" color="gray">
                  {item.reason}
                </Text>
              </Flex>
            ) : (
              item.label
            )}
          </DropdownMenu.Item>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

/** A row's actions as Radix buttons or one menu. */
export const RowActionButtons = /* @__PURE__ */ createRowActionButtons({
  Action,
  Strip,
  Menu,
  iconFor: iconForRowAction,
});
