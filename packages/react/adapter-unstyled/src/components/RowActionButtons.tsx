/** A row's actions, decided by the binding and drawn as native buttons. */
import {
  createRowActionButtons,
  FLOATING_MENU_STYLE,
  floatMenu,
  type KitRowActionMenuProps,
  type KitRowActionProps,
} from "@adapttable/react/adapter";
import {
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import { useClassNames } from "./classNamesContext";
import { iconForRowAction, MoreVerticalIcon } from "./icons";
import { placeOverlayBelowTrigger } from "./overlayPlacement";

const targetOf = (size: number | undefined) => ({
  minWidth: size,
  minHeight: size,
});

/** One action: its glyph (named in a tooltip) or its caption. */
function Action({
  label,
  icon,
  color,
  disabled,
  reason,
  minTargetSize,
  onClick,
}: Readonly<KitRowActionProps>) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={reason ?? (icon ? label : undefined)}
      aria-label={label}
      style={targetOf(minTargetSize)}
      data-adapttable-part="action-button"
      data-color={color}
      className={useClassNames().actionButton}
      onClick={onClick}
    >
      {icon ?? label}
    </button>
  );
}

function Strip({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

/** An action fills its line of the menu, whatever width its button class gives. */
const ITEM_STYLE = { width: "auto" };

/** An entry with its reason takes the height of both lines. */
const BLOCKED_ITEM_STYLE = { ...ITEM_STYLE, height: "auto" };

/** Why an action cannot run, on a line of its own under the caption. */
const REASON_STYLE = { display: "block" };

/**
 * The actions in a native disclosure, one above the other in a list beside the
 * trigger. It closes once one is chosen, on Escape, or on a press outside.
 */
function Menu({
  label,
  minTargetSize,
  items,
}: Readonly<KitRowActionMenuProps>) {
  const classNames = useClassNames();
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // Escape closes the open menu wherever focus sits inside it, and hands focus
  // back to the trigger, as this kit's other disclosures do.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const menu = detailsRef.current;
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (!menu?.open) return;
      event.preventDefault();
      menu.open = false;
      menu.querySelector("summary")?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    const menu = detailsRef.current;
    const list = listRef.current;
    const settle =
      menu && list
        ? floatMenu(menu, list, placeOverlayBelowTrigger)
        : undefined;
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      settle?.();
    };
  }, [open]);
  return (
    <details
      ref={detailsRef}
      data-adapttable-part="row-actions-menu"
      className={classNames.rowActionsMenu}
      onPointerDown={(event) => event.stopPropagation()}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary
        style={targetOf(minTargetSize)}
        data-adapttable-part="row-actions-trigger"
        className={classNames.rowActionsTrigger}
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
      >
        <MoreVerticalIcon />
      </summary>
      <div
        ref={listRef}
        data-adapttable-part="row-actions-list"
        className={classNames.rowActionsList}
        style={FLOATING_MENU_STYLE}
      >
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={item.disabled}
            title={item.reason}
            aria-label={item.label}
            style={{
              ...(item.reason ? BLOCKED_ITEM_STYLE : ITEM_STYLE),
              ...targetOf(item.minTargetSize),
            }}
            data-adapttable-part="action-button"
            data-color={item.color}
            className={classNames.actionButton}
            onClick={(event: MouseEvent) => {
              event.stopPropagation();
              const menu = detailsRef.current;
              menu?.removeAttribute("open");
              // The closed list cannot hold the focus. The action comes after,
              // so a dialog it opens still takes it.
              menu?.querySelector("summary")?.focus();
              item.onSelect();
            }}
          >
            {item.icon}
            {item.reason ? (
              <span>
                {item.label}
                <small style={REASON_STYLE}>{item.reason}</small>
              </span>
            ) : (
              item.label
            )}
          </button>
        ))}
      </div>
    </details>
  );
}

/** A row's actions as native buttons or one disclosure. */
export const RowActionButtons = /* @__PURE__ */ createRowActionButtons({
  Action,
  Strip,
  Menu,
  iconFor: iconForRowAction,
});
