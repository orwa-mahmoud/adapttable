import {
  ContextMenuChrome,
  type ContextMenuChromeProps,
  type ContextMenuItemProps,
  type ContextMenuSlots,
  type ContextMenuSurfaceProps,
} from "@adapttable/react/adapter";
import { Menu } from "@base-ui/react/menu";
import { useMemo, useRef } from "react";

import { cx } from "../ui";
import { MENU_DANGER, MENU_POPUP, MENU_SEPARATOR } from "./floatingLook";
import { PortalContainerProvider, usePortalContainer } from "./portalContainer";

/**
 * Base UI focuses the first entry of a menu it opened from the keyboard. This
 * one opens at a point, so the library would start on the popup itself: the
 * first entry takes the focus, unless the reader is already on another.
 */
function enterFirstEntry(popup: HTMLElement | null): void {
  if (!popup) return;
  const active = document.activeElement;
  if (active !== popup && popup.contains(active)) return;
  popup
    .querySelector<HTMLElement>('[role="menuitem"]:not([data-disabled])')
    ?.focus({ preventScroll: true });
}

/**
 * Base UI's own `Menu`, open for as long as it is mounted and anchored to the
 * point the pointer was: focus, the arrow keys, typeahead and dismissal are
 * the library's.
 */
function Surface({
  at,
  label,
  onClose,
  children,
  className,
}: Readonly<ContextMenuSurfaceProps>) {
  const portalContainer = usePortalContainer();
  const anchor = useMemo(
    () => ({ getBoundingClientRect: () => new DOMRect(at.x, at.y, 0, 0) }),
    [at.x, at.y]
  );
  const popupRef = useRef<HTMLDivElement>(null);
  return (
    <Menu.Root
      open
      onOpenChangeComplete={(open) => {
        if (open) enterFirstEntry(popupRef.current);
      }}
      // A right-click elsewhere in the table opens the menu there.
      modal={false}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Menu.Portal container={portalContainer}>
        <Menu.Positioner
          className="adapttable-popup-positioner"
          side="bottom"
          align="start"
          anchor={anchor}
        >
          <Menu.Popup
            ref={popupRef}
            aria-label={label}
            className={cx("adapttable-popup", className)}
            data-adapttable-part="context-menu"
            style={MENU_POPUP}
          >
            {children}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function Item({ item, onSelect }: ContextMenuItemProps) {
  return (
    <Menu.Item
      className="adapttable-select-item"
      closeOnClick={false}
      disabled={item.disabled}
      style={item.danger === true ? MENU_DANGER : undefined}
      data-adapttable-part="context-menu-item"
      onClick={onSelect}
    >
      {item.label}
    </Menu.Item>
  );
}

function Separator() {
  return (
    <Menu.Separator
      data-adapttable-part="context-menu-separator"
      style={MENU_SEPARATOR}
    />
  );
}

const slots: ContextMenuSlots = { Surface, Item, Separator };

/** base-ui-owned right-click menu. */
export function ContextMenu(
  props: Readonly<Omit<ContextMenuChromeProps, "slots">>
) {
  // The menu opens where the table is, fullscreen included.
  const outer = usePortalContainer();
  return (
    <PortalContainerProvider value={props.container ?? outer}>
      <ContextMenuChrome {...props} slots={slots} />
    </PortalContainerProvider>
  );
}
