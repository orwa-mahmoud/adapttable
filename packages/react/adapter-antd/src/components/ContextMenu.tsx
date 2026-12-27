import {
  ContextMenuChrome,
  type ContextMenuChromeProps,
  type ContextMenuItemProps,
  type ContextMenuSlots,
  type ContextMenuSurfaceProps,
  useMenuKeyboard,
} from "@adapttable/react/adapter";
import { Button, Divider, Popover } from "antd";

/**
 * The kit's own overlay, opened at the point the pointer was.
 *
 * This kit builds its column menu on a Popover rather than a Menu
 * primitive, so the context menu follows it — same portalling, same
 * dismissal, same elevated surface its users already know. The trigger is a
 * one-pixel element parked at the click point, because an overlay attaches
 * to an element and a right-click only has coordinates. antd places a
 * popover only beside an anchor that has a size, so the pixel is real,
 * transparent, and passes pointer events through.
 *
 * `role="menu"`, the entries' `menuitem` roles and the menu's keyboard are
 * added here: a Popover has no menu semantics of its own, and a list of
 * actions that does not announce itself as one is a menu only to people who
 * can see it.
 */
const anchorStyle = (at: { x: number; y: number }) =>
  ({
    position: "fixed",
    left: at.x,
    top: at.y,
    width: 1,
    height: 1,
    opacity: 0,
    pointerEvents: "none",
  }) as const;

/** The menu itself, mounted with the popover's content. */
function Entries({
  label,
  className,
  onClose,
  children,
}: Readonly<
  Pick<ContextMenuSurfaceProps, "label" | "className" | "onClose" | "children">
>) {
  const { ref, onKeyDown } = useMenuKeyboard(onClose);
  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      className={className}
      data-adapttable-part="context-menu"
      style={{ display: "flex", flexDirection: "column", minWidth: 160 }}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>
  );
}

function Surface({
  at,
  label,
  onClose,
  children,
  className,
}: Readonly<ContextMenuSurfaceProps>) {
  return (
    <Popover
      open
      trigger="click"
      placement="bottomLeft"
      arrow={false}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      content={
        <Entries label={label} className={className} onClose={onClose}>
          {children}
        </Entries>
      }
    >
      <span aria-hidden="true" style={anchorStyle(at)} />
    </Popover>
  );
}

function Item({ item, onSelect }: ContextMenuItemProps) {
  return (
    <Button
      type="text"
      role="menuitem"
      tabIndex={-1}
      block
      danger={item.danger}
      disabled={item.disabled}
      style={{ justifyContent: "flex-start" }}
      data-adapttable-part="context-menu-item"
      onClick={onSelect}
    >
      {item.label}
    </Button>
  );
}

function Separator() {
  return (
    <Divider
      style={{ margin: "4px 0" }}
      data-adapttable-part="context-menu-separator"
    />
  );
}

const slots: ContextMenuSlots = { Surface, Item, Separator };

/** antd-owned right-click menu. */
export function ContextMenu(
  props: Readonly<Omit<ContextMenuChromeProps, "slots">>
) {
  return <ContextMenuChrome {...props} slots={slots} />;
}
