import {
  ContextMenuChrome,
  type ContextMenuChromeProps,
  type ContextMenuItemProps,
  type ContextMenuSlots,
  useMenuKeyboard,
} from "@adapttable/react/adapter";
import { type ReactNode, useEffect } from "react";

import type { DataTableClassNames } from "../types";
import { ClassNamesProvider, useClassNames } from "./classNamesContext";

/**
 * The native menu.
 *
 * Every other kit anchors its own menu to the ref the chrome supplies and
 * gets focus management, portalling and dismissal from that kit. There is
 * no kit here, so the binding's menu keyboard places focus, walks the
 * entries and answers Escape, and a mousedown outside dismisses.
 */
function Surface({
  label,
  className,
  onClose,
  children,
}: Readonly<{
  label: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}>) {
  const { ref, onKeyDown } = useMenuKeyboard(onClose);
  useEffect(() => {
    const dismiss = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    // Capture, so the dismiss happens before whatever the click would do.
    document.addEventListener("mousedown", dismiss, true);
    return () => {
      document.removeEventListener("mousedown", dismiss, true);
    };
  }, [onClose, ref]);
  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      data-adapttable-part="context-menu"
      className={className}
      style={{ position: "fixed", zIndex: 1000 }}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  );
}

function Item({ item, onSelect }: ContextMenuItemProps) {
  const { contextMenuItem } = useClassNames();
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      disabled={item.disabled}
      data-adapttable-part="context-menu-item"
      data-danger={item.danger === true ? "" : undefined}
      className={contextMenuItem}
      onClick={onSelect}
    >
      {item.label}
    </button>
  );
}

function Separator() {
  const { contextMenuSeparator } = useClassNames();
  return (
    <hr
      data-adapttable-part="context-menu-separator"
      className={contextMenuSeparator}
    />
  );
}

const slots: ContextMenuSlots = { Surface, Item, Separator };

/**
 * Unstyled context menu: semantic markup with class hooks, no styles.
 *
 * The slots read the class map from context, so their identity holds across
 * renders — a menu that remounts loses the focus it just placed on its first
 * entry — and each menu on a page still gets its own map.
 */
export function ContextMenu(
  props: Readonly<
    Omit<ContextMenuChromeProps, "slots"> & {
      classNames?: DataTableClassNames;
    }
  >
) {
  const { classNames, ...rest } = props;
  return (
    <ClassNamesProvider classNames={classNames}>
      <ContextMenuChrome
        {...rest}
        className={classNames?.contextMenu}
        slots={slots}
      />
    </ClassNamesProvider>
  );
}
