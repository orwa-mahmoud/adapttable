/** A part name on MUI's select, set on the control a reader operates. */
import type { KitDataAttributes } from "@adapttable/react/adapter";
import type { SelectProps } from "@mui/material";
import type { HTMLAttributes } from "react";

/**
 * Slot props that put attributes on a `<TextField select>`'s control, not on
 * the field around it.
 */
export function selectControl(
  attributes: HTMLAttributes<HTMLDivElement> & KitDataAttributes
): { readonly select: Pick<SelectProps, "SelectDisplayProps"> } {
  return { select: { SelectDisplayProps: attributes } };
}
