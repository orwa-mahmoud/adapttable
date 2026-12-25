/** A row's actions, decided by the binding and drawn with Base UI's controls. */
import {
  createRowActionButtons,
  isDangerColor,
  type KitRowActionMenuProps,
  type KitRowActionProps,
} from "@adapttable/react/adapter";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import { type ReactNode, useState } from "react";

import { iconForRowAction, MoreVerticalIcon } from "../icons";
import { Button, Flex, IconButton, Text } from "../ui";
import { actionColor, useAccentColor } from "./accent";
import { MENU_DANGER, MENU_POPUP } from "./floatingLook";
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
  const tone = actionColor(color) ?? accent;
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
  const [open, setOpen] = useState(false);
  return (
    <BaseMenu.Root open={open} onOpenChange={setOpen}>
      <BaseMenu.Trigger
        render={
          <IconButton
            size="1"
            variant="ghost"
            color="gray"
            aria-label={label}
            style={targetOf(minTargetSize)}
            data-adapttable-part="row-actions-trigger"
            onClick={(event) => event.stopPropagation()}
          >
            <MoreVerticalIcon />
          </IconButton>
        }
      />
      <BaseMenu.Portal container={portalContainer}>
        <BaseMenu.Positioner
          className="adapttable-popup-positioner"
          side="bottom"
          align="end"
        >
          <BaseMenu.Popup
            className="adapttable-popup"
            data-adapttable-part="row-actions-menu"
            style={MENU_POPUP}
            onClick={(event) => event.stopPropagation()}
          >
            {items.map((item) => (
              <BaseMenu.Item
                key={item.key}
                disabled={item.disabled}
                data-adapttable-part="action-button"
                title={item.reason}
                onClick={(event) => {
                  // Base UI would focus the entry again, and take the focus
                  // from what the action opened.
                  event.preventBaseUIHandler();
                  setOpen(false);
                  item.onSelect();
                }}
                className="adapttable-select-item"
                style={{
                  ...targetOf(item.minTargetSize),
                  ...(isDangerColor(item.color) ? MENU_DANGER : undefined),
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
              </BaseMenu.Item>
            ))}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

/** A row's actions as Base UI buttons or one menu. */
export const RowActionButtons = /* @__PURE__ */ createRowActionButtons({
  Action,
  Strip,
  Menu,
  iconFor: iconForRowAction,
});
