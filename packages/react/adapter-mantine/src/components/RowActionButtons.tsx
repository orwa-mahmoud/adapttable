/** A row's actions, decided by the binding and drawn with Mantine's controls. */
import {
  createRowActionButtons,
  type KitRowActionMenuProps,
  type KitRowActionProps,
  returnFocus,
} from "@adapttable/react/adapter";
import {
  ActionIcon,
  Button,
  Group,
  Menu as MantineMenu,
  Text,
  Tooltip,
} from "@mantine/core";
import { type ReactNode, useRef } from "react";

import { iconForRowAction, MoreVerticalIcon } from "../icons";

const targetOf = (size: number | undefined) => ({
  minWidth: size,
  minHeight: size,
});

const REASON_ANCHOR = { display: "inline-flex" } as const;

/**
 * One action: a glyph named in a tooltip, or a compact caption. A blocked one
 * says why in the tooltip, which opens over the box around it: a disabled
 * button takes no pointer.
 */
function Action({
  label,
  icon,
  color,
  disabled,
  reason,
  minTargetSize,
  onClick,
}: Readonly<KitRowActionProps>) {
  const shared = {
    variant: "subtle",
    color,
    disabled,
    "aria-description": reason,
    style: targetOf(minTargetSize),
    "data-adapttable-part": "action-button",
    onClick,
  } as const;
  const button = icon ? (
    <ActionIcon {...shared} size="sm" aria-label={label}>
      {icon}
    </ActionIcon>
  ) : (
    <Button {...shared} size="compact-sm">
      {label}
    </Button>
  );
  const tip = reason ?? (icon ? label : undefined);
  if (tip === undefined) return button;
  return (
    <Tooltip label={tip} withArrow openDelay={200}>
      {reason === undefined ? (
        button
      ) : (
        <span style={REASON_ANCHOR}>{button}</span>
      )}
    </Tooltip>
  );
}

function Strip({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Group gap={4} justify="flex-end" wrap="nowrap">
      {children}
    </Group>
  );
}

const MENU_SELECTOR = '[data-adapttable-part="row-actions-menu"]';

function Menu({
  label,
  minTargetSize,
  items,
}: Readonly<KitRowActionMenuProps>) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <MantineMenu
      withinPortal
      position="bottom-end"
      shadow="sm"
      // Mantine would take the focus back from what an action opened.
      returnFocus={false}
      onClose={() => {
        // The menu goes with the focus in it: the button takes it back.
        if (document.activeElement?.closest(MENU_SELECTOR)) {
          triggerRef.current?.focus();
        }
        returnFocus(triggerRef);
      }}
    >
      <MantineMenu.Target>
        <ActionIcon
          ref={triggerRef}
          variant="subtle"
          size="sm"
          aria-label={label}
          style={targetOf(minTargetSize)}
          data-adapttable-part="row-actions-trigger"
          onClick={(event) => event.stopPropagation()}
        >
          <MoreVerticalIcon />
        </ActionIcon>
      </MantineMenu.Target>
      <MantineMenu.Dropdown
        data-adapttable-part="row-actions-menu"
        onClick={(event) => event.stopPropagation()}
      >
        {items.map((item) => (
          <MantineMenu.Item
            key={item.key}
            disabled={item.disabled}
            color={item.color}
            leftSection={item.icon}
            style={targetOf(item.minTargetSize)}
            data-adapttable-part="action-button"
            title={item.reason}
            onClick={item.onSelect}
          >
            {item.label}
            {item.reason ? (
              <Text component="span" display="block" size="xs" c="dimmed">
                {item.reason}
              </Text>
            ) : null}
          </MantineMenu.Item>
        ))}
      </MantineMenu.Dropdown>
    </MantineMenu>
  );
}

/** A row's actions as Mantine buttons or one menu. */
export const RowActionButtons = /* @__PURE__ */ createRowActionButtons({
  Action,
  Strip,
  Menu,
  iconFor: iconForRowAction,
});
