/** The saved-views menu, drawn by the binding with Mantine's controls. */
import type { UseSavedViewsOptions } from "@adapttable/react";
import {
  createSavedViewsMenu,
  type KitButtonProps,
  type KitIconButtonProps,
  type KitSavedViewsLook,
  type TableLabels,
} from "@adapttable/react/adapter";
import { Button as MantineButton, rem } from "@mantine/core";
import type { ReactElement } from "react";

import { CloseIcon } from "../icons";
import { Popover } from "./ColumnMenu";
import { Divider, iconButton, Text, TextInput, unclipped } from "./primitives";

/**
 * The label strings the saved-views menu renders.
 *
 * @public
 */
export type SavedViewsLabels = Pick<
  Required<TableLabels>,
  "savedViews" | "saveView" | "viewName" | "deleteView"
> &
  Pick<TableLabels, "savedViewsError">;

/**
 * Props for {@link SavedViewsMenu}.
 *
 * @public
 */
export interface SavedViewsMenuProps {
  /** Storage + URL backend wiring, forwarded to core's `useSavedViews`. */
  options: UseSavedViewsOptions;
  /** Resolved table labels (trigger, save row, delete action). */
  labels: SavedViewsLabels;
}

/**
 * The menu's buttons: the trigger at Mantine's default size, each view a
 * quiet compact button that fills its row, the save button filled.
 */
function Button({
  elementRef,
  variant,
  tone: _tone,
  fullWidth,
  justify,
  busy: _busy,
  style,
  ...rest
}: Readonly<KitButtonProps>) {
  if (variant === "outlined")
    return (
      <MantineButton
        ref={elementRef}
        type="button"
        size="sm"
        variant="default"
        style={style}
        {...rest}
      />
    );
  const quiet = variant === "text";
  return (
    <MantineButton
      ref={elementRef}
      type="button"
      size={quiet ? "compact-sm" : "xs"}
      variant={quiet ? "subtle" : "filled"}
      justify={justify ? "flex-start" : undefined}
      style={fullWidth ? { flex: 1, ...style } : style}
      {...rest}
    />
  );
}

/** Mantine's own unit: a length that follows the theme's `scale`. */
const STEP = /* @__PURE__ */ rem(4);

const ROW = {
  display: "flex",
  flexWrap: "nowrap",
  alignItems: "center",
  gap: /* @__PURE__ */ rem(6),
} as const;

const LOOK: KitSavedViewsLook = {
  panel: {
    padding: STEP,
    minWidth: /* @__PURE__ */ rem(220),
    maxHeight: `min(70vh, ${/* @__PURE__ */ rem(360)})`,
  },
  row: { ...ROW, padding: `${/* @__PURE__ */ rem(2)} ${STEP}` },
  divider: { marginBlock: STEP },
  saveRow: { ...ROW, padding: STEP },
  nameInput: { flex: 1 },
};

const useLook = (): KitSavedViewsLook => LOOK;

const IconButton = /* @__PURE__ */ iconButton("sm");
/** A view's delete button, its glyph's press area whole. */
const DeleteButton = ({ style, ...rest }: Readonly<KitIconButtonProps>) => (
  <IconButton {...rest} style={unclipped(style)} />
);

/**
 * Saved-views toolbar menu: a popover listing the captured views (click to
 * apply and close, the trailing ✕ to delete it) above a save row that
 * captures the table's CURRENT URL state under the typed name. Pairs with
 * core's `useSavedViews` and composes into the `toolbar` slot — or let
 * `<DataTable savedViews>` mount it for you next to the Columns menu.
 *
 * @public
 */
export const SavedViewsMenu: (
  props: Readonly<SavedViewsMenuProps>
) => ReactElement = /* @__PURE__ */ createSavedViewsMenu(
  {
    Button,
    IconButton: DeleteButton,
    TextInput,
    Text,
    Popover,
    Divider,
    deleteIcon: <CloseIcon size={12} />,
  },
  useLook
);
