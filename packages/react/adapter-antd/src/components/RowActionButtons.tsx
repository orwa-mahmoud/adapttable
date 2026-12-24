/** A row's actions, decided by the binding and drawn with antd's controls. */
import {
  createRowActionButtons,
  isDangerColor,
  type KitDataAttributes,
  type KitRowActionMenuProps,
  type KitRowActionProps,
} from "@adapttable/react/adapter";
import { Button, Dropdown, type MenuRef, Tooltip, Typography } from "antd";
import {
  cloneElement,
  isValidElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useEffect,
  useRef,
} from "react";

import { iconForRowAction, MoreVerticalIcon } from "../icons";

const targetOf = (size: number | undefined) => ({
  minWidth: size,
  minHeight: size,
});

/** A tooltip is a label, not a control: it must not hold the pointer. */
const PASS_THROUGH = { root: { pointerEvents: "none" } } as const;

/** One action: a text button, its glyph or its caption, explained on hover. */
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
    <Tooltip
      title={reason ?? label}
      // Over the next row's buttons, a bubble that held the pointer would
      // swallow the click meant for them.
      styles={PASS_THROUGH}
    >
      <Button
        size="small"
        type="text"
        danger={isDangerColor(color)}
        disabled={disabled}
        icon={icon}
        title={reason}
        aria-label={label}
        style={targetOf(minTargetSize)}
        data-adapttable-part="action-button"
        onClick={onClick}
      >
        {icon ? undefined : label}
      </Button>
    </Tooltip>
  );
}

function Strip({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

/**
 * The part goes on antd's own menu, which takes the focus and walks its
 * entries: an element around it would keep the keyboard out.
 */
const MENU_PART: KitDataAttributes = {
  "data-adapttable-part": "row-actions-menu",
};
const MENU_SELECTOR = '[data-adapttable-part="row-actions-menu"]';

/** A ref whose menu takes the focus once, as it mounts. */
function useFocusOnMount(): RefObject<MenuRef | null> {
  const menuRef = useRef<MenuRef>(null);
  useEffect(() => {
    menuRef.current?.focus({ preventScroll: true });
  }, []);
  return menuRef;
}

/**
 * antd's menu, taking the focus as it opens. It mounts with each opening and
 * adds no element of its own.
 */
function FocusedMenu({ menu }: Readonly<{ menu: ReactNode }>) {
  const menuRef = useFocusOnMount();
  return isValidElement<RefAttributes<MenuRef>>(menu)
    ? cloneElement(menu, { ref: menuRef })
    : menu;
}

function Menu({
  label,
  minTargetSize,
  items,
}: Readonly<KitRowActionMenuProps>) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <Dropdown
      trigger={["click"]}
      destroyOnHidden
      popupRender={(menu) => <FocusedMenu menu={menu} />}
      onOpenChange={(open) => {
        // The menu goes with the focus in it: the button takes it back.
        if (!open && document.activeElement?.closest(MENU_SELECTOR)) {
          triggerRef.current?.focus();
        }
      }}
      menu={{
        ...MENU_PART,
        items: items.map((item) => ({
          key: item.key,
          label: item.reason ? (
            <>
              <div>{item.label}</div>
              <Typography.Text type="secondary">{item.reason}</Typography.Text>
            </>
          ) : (
            item.label
          ),
          icon: item.icon,
          disabled: item.disabled,
          danger: isDangerColor(item.color),
          title: item.reason,
          style: targetOf(item.minTargetSize),
          "data-adapttable-part": "action-button",
        })),
        onClick: (info) => {
          // The menu sits inside the row, so the choice must not read as a
          // click on the row underneath it.
          info.domEvent.stopPropagation();
          items.find((item) => item.key === info.key)?.onSelect();
        },
      }}
    >
      <Button
        ref={triggerRef}
        size="small"
        type="text"
        aria-label={label}
        style={targetOf(minTargetSize)}
        data-adapttable-part="row-actions-trigger"
        icon={<MoreVerticalIcon />}
        onClick={(event) => event.stopPropagation()}
      />
    </Dropdown>
  );
}

/** A row's actions as antd text buttons or one dropdown. */
export const RowActionButtons = /* @__PURE__ */ createRowActionButtons({
  Action,
  Strip,
  Menu,
  iconFor: iconForRowAction,
});
