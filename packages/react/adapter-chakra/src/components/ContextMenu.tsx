import {
  ContextMenuChrome,
  type ContextMenuChromeProps,
  type ContextMenuItemProps,
  type ContextMenuSlots,
  type ContextMenuSurfaceProps,
} from "@adapttable/react/adapter";
import { Menu } from "@chakra-ui/react";

import { KitPortal } from "./kitPortal";

/**
 * Chakra's own menu, opened at the point the pointer was.
 *
 * A right-click has coordinates and no trigger element, so the menu is placed
 * against a zero-size rectangle there. Focus, the arrows, Home, End,
 * typeahead, Escape and an outside press are the menu's. The chrome closes
 * the menu before an entry runs, so the menu does not close itself on a
 * choice.
 */
function Surface({
  at,
  label,
  onClose,
  children,
  className,
}: Readonly<ContextMenuSurfaceProps>) {
  return (
    <Menu.Root
      open
      aria-label={label}
      closeOnSelect={false}
      onOpenChange={(details) => {
        if (!details.open) onClose();
      }}
      positioning={{
        placement: "bottom-start",
        gutter: 0,
        getAnchorRect: () => ({ x: at.x, y: at.y, width: 0, height: 0 }),
      }}
    >
      <KitPortal>
        <Menu.Positioner>
          <Menu.Content
            className={className}
            data-adapttable-part="context-menu"
          >
            {children}
          </Menu.Content>
        </Menu.Positioner>
      </KitPortal>
    </Menu.Root>
  );
}

function Item({ item, onSelect }: ContextMenuItemProps) {
  return (
    <Menu.Item
      value={item.key}
      disabled={item.disabled}
      color={item.danger === true ? "fg.error" : undefined}
      _hover={
        item.danger === true ? { bg: "bg.error", color: "fg.error" } : undefined
      }
      data-adapttable-part="context-menu-item"
      onClick={onSelect}
    >
      {item.label}
    </Menu.Item>
  );
}

function Separator() {
  return <Menu.Separator data-adapttable-part="context-menu-separator" />;
}

const slots: ContextMenuSlots = { Surface, Item, Separator };

/** chakra-owned right-click menu. */
export function ContextMenu(
  props: Readonly<Omit<ContextMenuChromeProps, "slots">>
) {
  return <ContextMenuChrome {...props} slots={slots} />;
}
