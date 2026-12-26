/** The toolbar's filters control, drawn with MUI's button. */
import {
  createFiltersControl,
  type KitDataAttributes,
  type KitFiltersButtonProps,
} from "@adapttable/react/adapter";
import { Badge, Button as MuiButton } from "@mui/material";
import type { HTMLAttributes } from "react";

import { FiltersIcon } from "../icons";
import { START_ICON } from "./startIcon";

const INLINE_FLEX = { display: "inline-flex" } as const;
const COUNT_BADGE: HTMLAttributes<HTMLSpanElement> & KitDataAttributes = {
  "data-adapttable-part": "filters-count",
};
const FILTERS_COUNT = { badge: COUNT_BADGE };

/** The filters button, with the active count as MUI's badge. */
export function FiltersButton({
  elementRef,
  label,
  count,
  expanded,
  open,
  onPointerDown,
  onClick,
}: Readonly<KitFiltersButtonProps>) {
  return (
    <Badge color="primary" badgeContent={count} slotProps={FILTERS_COUNT}>
      <MuiButton
        ref={elementRef}
        variant="outlined"
        size="small"
        sx={START_ICON}
        startIcon={
          <span data-adapttable-part="filters-icon" style={INLINE_FLEX}>
            <FiltersIcon />
          </span>
        }
        aria-expanded={expanded}
        data-adapttable-part="filters-button"
        data-active={open || undefined}
        onPointerDown={onPointerDown}
        onClick={onClick}
      >
        {label}
      </MuiButton>
    </Badge>
  );
}

/** The button and the popover that opens from it. */
export const FiltersControl = /* @__PURE__ */ createFiltersControl({
  FiltersButton,
  filtersPopover: "anchor",
});
