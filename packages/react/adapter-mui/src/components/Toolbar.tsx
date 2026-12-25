/** The toolbar, drawn by the binding with MUI's controls. */
import {
  createToolbar,
  type KitDataAttributes,
  type KitFiltersButtonProps,
  type KitRowsPerPageProps,
  type KitToolbarFrameProps,
} from "@adapttable/react/adapter";
import {
  Badge,
  Button as MuiButton,
  MenuItem,
  Stack,
  TextField,
} from "@mui/material";
import type { HTMLAttributes } from "react";

import { FiltersIcon } from "../icons";
import { Button } from "./primitives";
import { selectControl } from "./selectControl";
import { START_ICON } from "./startIcon";

const ROW = {
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
} as const;
const CONTROLS = { alignItems: "center", flexWrap: "wrap" } as const;

/** Search on one side, the controls on the other, wrapping when narrow. */
function Frame({ start, search, controls }: Readonly<KitToolbarFrameProps>) {
  return (
    <Stack direction="row" spacing={1} useFlexGap sx={ROW}>
      {start}
      {search}
      <Stack direction="row" spacing={1} useFlexGap sx={CONTROLS}>
        {controls}
      </Stack>
    </Stack>
  );
}

const ROWS_PER_PAGE = /* @__PURE__ */ selectControl({
  "data-adapttable-part": "rows-per-page",
});

const INLINE_FLEX = { display: "inline-flex" } as const;
const COUNT_BADGE: HTMLAttributes<HTMLSpanElement> & KitDataAttributes = {
  "data-adapttable-part": "filters-count",
};
const FILTERS_COUNT = { badge: COUNT_BADGE };

/** The filters button, with the active count as MUI's badge. */
function FiltersButton({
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

function RowsPerPage({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitRowsPerPageProps>) {
  return (
    <TextField
      select
      size="small"
      label={label}
      value={value}
      onChange={(event) => onValueChange(Number(event.target.value))}
      slotProps={ROWS_PER_PAGE}
      sx={{ minWidth: 132 }}
    >
      {options.map((size) => (
        <MenuItem key={size} value={size}>
          {size}
        </MenuItem>
      ))}
    </TextField>
  );
}

/** The toolbar: search, sort, filters, menus, extras and page size. */
export const Toolbar = /* @__PURE__ */ createToolbar({
  Frame,
  Button,
  FiltersButton,
  filtersPopover: "anchor",
  RowsPerPage,
});
