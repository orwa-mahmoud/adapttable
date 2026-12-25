/** A row's actions, decided by the binding and drawn with Chakra's controls. */
import {
  createRowActionButtons,
  type KitRowActionMenuProps,
  type KitRowActionProps,
  returnFocus,
} from "@adapttable/react/adapter";
import {
  Button,
  HStack,
  IconButton,
  Menu as ChakraMenu,
  Stack,
  Text,
} from "@chakra-ui/react";
import { type ReactNode, useRef, useState } from "react";

import { iconForRowAction, MoreVerticalIcon } from "../icons";
import { useAccentColor } from "./accent";
import { KitPortal } from "./kitPortal";
import { Tooltip } from "./primitives";
import { useHostFocus } from "./useHostFocus";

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
  const shared = {
    size: "sm",
    variant: "ghost",
    colorPalette: color ?? accent,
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
        <IconButton {...shared} aria-label={label}>
          {icon}
        </IconButton>
      ) : (
        <Button {...shared}>{label}</Button>
      )}
    </Tooltip>
  );
}

function Strip({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <HStack gap={1} justify="flex-end">
      {children}
    </HStack>
  );
}

function Menu({
  label,
  minTargetSize,
  items,
}: Readonly<KitRowActionMenuProps>) {
  const accent = useAccentColor();
  // The menu's portal arrives with its first opening; a closed menu on every
  // row leaves nothing in `document.body`.
  const [opened, setOpened] = useState(false);
  const hostFocus = useHostFocus();
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <ChakraMenu.Root
      positioning={{ placement: "bottom-end" }}
      onOpenChange={(details) => {
        if (details.open) setOpened(true);
      }}
    >
      <ChakraMenu.Trigger asChild>
        <IconButton
          ref={triggerRef}
          size="sm"
          variant="ghost"
          colorPalette={accent}
          aria-label={label}
          style={targetOf(minTargetSize)}
          data-adapttable-part="row-actions-trigger"
          onFocus={hostFocus.onFocus}
          onClick={(event) => event.stopPropagation()}
        >
          <MoreVerticalIcon />
        </IconButton>
      </ChakraMenu.Trigger>
      {opened && (
        <KitPortal>
          <ChakraMenu.Positioner>
            <ChakraMenu.Content
              data-adapttable-part="row-actions-menu"
              onClick={(event) => event.stopPropagation()}
            >
              {items.map((item) => (
                <ChakraMenu.Item
                  key={item.key}
                  value={item.key}
                  disabled={item.disabled}
                  colorPalette={item.color ?? accent}
                  style={targetOf(item.minTargetSize)}
                  data-adapttable-part="action-button"
                  title={item.reason}
                  onClick={() => {
                    hostFocus.run(item.onSelect);
                    returnFocus(triggerRef);
                  }}
                >
                  {item.icon}
                  {item.reason ? (
                    <Stack gap="0" align="flex-start">
                      <Text as="span">{item.label}</Text>
                      <Text as="span" fontSize="xs" color="fg.muted">
                        {item.reason}
                      </Text>
                    </Stack>
                  ) : (
                    item.label
                  )}
                </ChakraMenu.Item>
              ))}
            </ChakraMenu.Content>
          </ChakraMenu.Positioner>
        </KitPortal>
      )}
    </ChakraMenu.Root>
  );
}

/** A row's actions as Chakra buttons or one menu. */
export const RowActionButtons = /* @__PURE__ */ createRowActionButtons({
  Action,
  Strip,
  Menu,
  iconFor: iconForRowAction,
});
