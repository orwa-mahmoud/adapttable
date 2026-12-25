/** A row's actions, decided by the binding and drawn with MUI's controls. */
import {
  createRowActionButtons,
  type KitDataAttributes,
  type KitRowActionMenuProps,
  type KitRowActionProps,
} from "@adapttable/react/adapter";
import {
  Button,
  IconButton,
  ListItemText,
  Menu as MuiMenu,
  MenuItem,
  type PaperProps,
  Stack,
  Tooltip,
} from "@mui/material";
import { type ReactNode, useState } from "react";
import { flushSync } from "react-dom";

import { iconForRowAction, MoreVerticalIcon } from "../icons";
import { muiColor } from "./DesktopTable";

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
  const tone = muiColor(color);
  return (
    <Tooltip title={reason ?? label}>
      <span>
        {icon ? (
          <IconButton
            size="small"
            color={tone}
            disabled={disabled}
            aria-description={reason}
            aria-label={label}
            style={targetOf(minTargetSize)}
            data-adapttable-part="action-button"
            onClick={onClick}
          >
            {icon}
          </IconButton>
        ) : (
          <Button
            size="small"
            color={tone === "error" ? "error" : "inherit"}
            disabled={disabled}
            aria-description={reason}
            style={targetOf(minTargetSize)}
            data-adapttable-part="action-button"
            onClick={onClick}
          >
            {label}
          </Button>
        )}
      </span>
    </Tooltip>
  );
}

const END = { justifyContent: "flex-end" } as const;

function Strip({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Stack direction="row" spacing={0.5} sx={END}>
      {children}
    </Stack>
  );
}

const MENU_PAPER: PaperProps & KitDataAttributes = {
  "data-adapttable-part": "row-actions-menu",
};
const MENU_SLOT_PROPS = { paper: MENU_PAPER };

const MENU_ITEM = { gap: 1 } as const;
const ERROR_MENU_ITEM = { ...MENU_ITEM, color: "error.main" } as const;

/**
 * The overflow menu. A blocked entry states its reason as its second line:
 * MUI's disabled items take no pointer, so a tooltip would never open.
 */
function Menu({
  label,
  minTargetSize,
  items,
}: Readonly<KitRowActionMenuProps>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <IconButton
        size="small"
        aria-label={label}
        style={targetOf(minTargetSize)}
        data-adapttable-part="row-actions-trigger"
        onClick={(event) => {
          event.stopPropagation();
          setAnchor(event.currentTarget);
        }}
      >
        <MoreVerticalIcon />
      </IconButton>
      <MuiMenu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={MENU_SLOT_PROPS}
        onClick={(event) => event.stopPropagation()}
      >
        {items.map((item) => (
          <MenuItem
            key={item.key}
            disabled={item.disabled}
            title={item.reason}
            style={targetOf(item.minTargetSize)}
            data-adapttable-part="action-button"
            sx={muiColor(item.color) === "error" ? ERROR_MENU_ITEM : MENU_ITEM}
            onClick={() => {
              // An open menu holds on to the focus. Closed first, it leaves it
              // to whatever the action opens.
              flushSync(() => setAnchor(null));
              item.onSelect();
            }}
          >
            {item.icon}
            {item.reason ? (
              <ListItemText primary={item.label} secondary={item.reason} />
            ) : (
              item.label
            )}
          </MenuItem>
        ))}
      </MuiMenu>
    </>
  );
}

/** A row's actions as MUI buttons or one menu. */
export const RowActionButtons = /* @__PURE__ */ createRowActionButtons({
  Action,
  Strip,
  Menu,
  iconFor: iconForRowAction,
});
