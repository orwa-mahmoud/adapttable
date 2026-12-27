/**
 * Material UI's primitives — every control the table draws, in MUI's own
 * components. The binding composes them into each feature; nothing here knows
 * which feature it serves.
 */
import {
  type KitButtonProps,
  type KitCheckboxProps,
  type KitDividerProps,
  type KitIconButtonProps,
  type KitMenuProps,
  type KitPopoverProps,
  type KitPrimitives,
  type KitSelectProps,
  type KitTextInputProps,
  type KitTextProps,
  type KitTone,
  returnFocus,
} from "@adapttable/react/adapter";
import type { PopoverActions } from "@mui/material";
import {
  Button as MuiButton,
  Checkbox as MuiCheckbox,
  CircularProgress,
  Divider as MuiDivider,
  FormControlLabel,
  IconButton as MuiIconButton,
  ListItemText,
  Menu as MuiMenu,
  MenuItem,
  Popover as MuiPopover,
  TextField,
  Typography,
} from "@mui/material";
import {
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { paperWith } from "./paperWith";

function iconColor(tone: KitTone | undefined): "default" | "primary" | "error" {
  if (tone === "danger") return "error";
  return tone === "primary" ? "primary" : "default";
}

const JUSTIFY_START = { justifyContent: "flex-start" } as const;

/** A captioned button. @public */
export function Button({
  elementRef,
  variant = "text",
  tone,
  justify,
  busy,
  disabled,
  ...rest
}: Readonly<KitButtonProps>) {
  return (
    <MuiButton
      ref={elementRef}
      type="button"
      size="small"
      variant={variant === "filled" ? "contained" : variant}
      color={tone === "danger" ? "error" : undefined}
      sx={justify ? JUSTIFY_START : undefined}
      disabled={disabled === true || busy === true}
      startIcon={
        busy ? <CircularProgress size={14} color="inherit" /> : undefined
      }
      {...rest}
    />
  );
}

/** A glyph button. @public */
export function IconButton({
  elementRef,
  variant,
  fullWidth: _fullWidth,
  justify: _justify,
  busy,
  disabled,
  tone,
  ...rest
}: Readonly<KitIconButtonProps>) {
  return (
    <MuiIconButton
      ref={elementRef}
      type="button"
      size="small"
      color={iconColor(tone)}
      sx={variant === "filled" ? FILLED_ICON_BUTTON : undefined}
      disabled={disabled === true || busy === true}
      aria-busy={busy === true ? true : undefined}
      {...rest}
    />
  );
}

/** A filled glyph button: the primary surface, the way MUI fills an icon. */
const FILLED_ICON_BUTTON = {
  bgcolor: "primary.main",
  color: "primary.contrastText",
  "&:hover": { bgcolor: "primary.dark" },
} as const;

/** A text field; `data-*` land on the input, `rootPart` on the field. @public */
export function TextInput({
  value,
  onValueChange,
  "aria-label": label,
  type = "text",
  placeholder,
  className,
  rootPart,
  style,
  fullWidth,
  disabled,
  elementRef,
  onKeyDown,
  id,
  invalid,
  onBlur,
  ...data
}: Readonly<KitTextInputProps>) {
  return (
    <TextField
      id={id}
      inputRef={elementRef}
      size="small"
      hiddenLabel
      error={invalid}
      type={type}
      value={value}
      placeholder={placeholder}
      className={className}
      fullWidth={fullWidth}
      disabled={disabled}
      style={style}
      data-adapttable-part={rootPart}
      onChange={(event) => onValueChange(event.target.value)}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      slotProps={{ htmlInput: { "aria-label": label, ...data } }}
    />
  );
}

/** A single choice from a list. @public */
export function Select({
  value,
  options,
  onValueChange,
  "aria-label": label,
  className,
  rootPart,
  fullWidth,
  disabled,
  label: caption,
  style,
  ...data
}: Readonly<KitSelectProps>) {
  return (
    <TextField
      select
      size="small"
      hiddenLabel={caption === undefined}
      label={caption}
      style={style}
      value={value}
      className={className}
      fullWidth={fullWidth}
      disabled={disabled}
      data-adapttable-part={rootPart}
      onChange={(event) => onValueChange(event.target.value)}
      slotProps={{
        select: { native: false },
        htmlInput: { "aria-label": label, ...data },
      }}
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

/** A labelled checkbox on its own line, inset from the panel edge. */
const LABELLED = { display: "flex", mx: 1 } as const;

/** A checkbox, labelled when it has a label. @public */
export function Checkbox({
  checked,
  onCheckedChange,
  indeterminate,
  label,
  "aria-label": ariaLabel,
  disabled,
  className,
  rootPart,
  style,
  ...data
}: Readonly<KitCheckboxProps>) {
  const box = (
    <MuiCheckbox
      size="small"
      checked={checked}
      indeterminate={indeterminate}
      disabled={disabled}
      className={label == null ? className : undefined}
      onChange={(_, next) => onCheckedChange(next)}
      slotProps={{ input: { "aria-label": ariaLabel, ...data } }}
    />
  );
  if (label == null) return box;
  return (
    <FormControlLabel
      label={label}
      className={className}
      data-adapttable-part={rootPart}
      style={style}
      sx={style ? undefined : LABELLED}
      control={box}
    />
  );
}

/** Beside the trigger, one edge aligned, free to reach the window edge. */
const beside = (side: "top" | "bottom", horizontal: "left" | "right") =>
  ({
    anchorOrigin: { vertical: side, horizontal },
    transformOrigin: {
      vertical: side === "top" ? "bottom" : "top",
      horizontal,
    },
    marginThreshold: 0,
  }) as const;

/**
 * Keep an open popover beside its trigger while its content changes height:
 * MUI places the paper as it opens, and again only when asked to.
 */
function usePlacedAgain(
  paper: HTMLElement | null,
  actions: RefObject<PopoverActions | null>
): void {
  useEffect(() => {
    if (!paper || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => {
      actions.current?.updatePosition();
    });
    observer.observe(paper);
    return () => observer.disconnect();
  }, [paper, actions]);
}

/** The trigger's edge a panel lines up with, so that it opens over the page. */
function edgeToAlign(trigger: HTMLElement): "left" | "right" {
  const { left, right } = trigger.getBoundingClientRect();
  const page = trigger.ownerDocument.documentElement.clientWidth;
  return left + right > page ? "right" : "left";
}

const POPOVER_PAPER = { px: 1, py: 0.5 } as const;
const MENU_PAPER = { minWidth: "12rem", p: 1 } as const;

/** A floating panel anchored to its trigger. @public */
export function Popover({
  trigger,
  children,
  open,
  onOpenChange,
  role = "dialog",
  part,
  className,
  style,
  placement,
  side = "bottom",
  flush,
  dir,
  "aria-label": label,
}: Readonly<KitPopoverProps>) {
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const [own, setOwn] = useState(false);
  const [paper, setPaper] = useState<HTMLElement | null>(null);
  const actions = useRef<PopoverActions | null>(null);
  usePlacedAgain(paper, actions);
  const id = useId();
  const shown = open ?? own;
  // MUI's popover never flips, so a trigger past the middle of the page opens
  // its panel towards the middle.
  const [edge, setEdge] = useState<"left" | "right">("left");
  useLayoutEffect(() => {
    if (shown && anchorRef.current) setEdge(edgeToAlign(anchorRef.current));
  }, [shown]);
  const set = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  return (
    <>
      {trigger({
        elementRef: anchorRef,
        onClick: () => set(!shown),
        "aria-expanded": shown,
        "aria-haspopup": role,
        "aria-controls": shown ? id : undefined,
      })}
      <MuiPopover
        id={id}
        action={actions}
        open={shown}
        // MUI reads the anchor's document even while the popover is closed, and
        // a server has none.
        anchorEl={shown ? () => anchorRef.current : null}
        onClose={() => set(false)}
        {...(placement ? beside(side, edge) : undefined)}
        slotProps={{
          paper: paperWith(part, {
            ref: setPaper,
            className,
            style,
            role,
            dir,
            "aria-label": label,
            sx: flush ? undefined : POPOVER_PAPER,
          }),
        }}
      >
        {children}
      </MuiPopover>
    </>
  );
}

/** A list of actions anchored to its trigger. @public */
export function Menu({
  trigger,
  items,
  "aria-label": label,
  part,
  itemPart,
}: Readonly<KitMenuProps>) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  // A click that closes the menu lands on the trigger too; hold the trigger
  // shut until focus is back on it, so the menu does not open again.
  const suppressOpenRef = useRef(false);
  const id = useId();
  const open = anchor !== null;
  const close = () => {
    suppressOpenRef.current = true;
    setAnchor(null);
    window.setTimeout(() => {
      returnFocus(triggerRef);
      window.setTimeout(() => {
        suppressOpenRef.current = false;
      }, 500);
    }, 0);
  };
  return (
    <>
      {trigger({
        elementRef: triggerRef,
        onClick: () => {
          if (!suppressOpenRef.current) setAnchor(triggerRef.current);
        },
        "aria-expanded": open,
        "aria-haspopup": "menu",
        "aria-controls": open ? id : undefined,
      })}
      <MuiMenu
        id={id}
        anchorEl={anchor}
        open={open}
        onClose={close}
        slotProps={{
          list: { "aria-label": label },
          paper: paperWith(part, { sx: MENU_PAPER }),
        }}
      >
        {items.map((item) => (
          <MenuItem
            key={item.id}
            disabled={item.disabled}
            data-adapttable-part={itemPart}
            onClick={() => {
              // An open menu holds on to the focus. Closed first, it leaves it
              // to whatever the choice opens.
              flushSync(close);
              item.onSelect();
            }}
          >
            {item.disabledReason ? (
              <ListItemText
                primary={item.label}
                secondary={item.disabledReason}
              />
            ) : (
              item.label
            )}
          </MenuItem>
        ))}
      </MuiMenu>
    </>
  );
}

const TEXT_VARIANT = {
  body: "body2",
  title: "subtitle2",
  caption: "caption",
} as const;

const TEXT_TONE = {
  secondary: { color: "text.secondary" },
  disabled: { color: "text.disabled" },
  danger: { color: "error.main" },
} as const;

/** A run of text in one of MUI's type roles. @public */
export function Text({
  variant = "body",
  tone,
  as,
  color: _color,
  ...rest
}: Readonly<KitTextProps>) {
  return (
    <Typography
      variant={TEXT_VARIANT[variant]}
      sx={tone ? TEXT_TONE[tone] : undefined}
      component={as ?? (variant === "title" ? "p" : "span")}
      {...rest}
    />
  );
}

/** A rule between groups. @public */
export function Divider({ style, ...data }: Readonly<KitDividerProps>) {
  return <MuiDivider style={style} {...data} />;
}

/** Every MUI primitive; the type check is that none is missing. */
export const primitives = {
  Button,
  IconButton,
  TextInput,
  Select,
  Checkbox,
  Popover,
  Menu,
  Text,
  Divider,
} satisfies KitPrimitives;
