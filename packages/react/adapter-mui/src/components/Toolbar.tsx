/** The toolbar, drawn by the binding with MUI's controls. */
import {
  createToolbar,
  type KitRowsPerPageProps,
  type KitToolbarFrameProps,
} from "@adapttable/react/adapter";
import { MenuItem, Stack, TextField } from "@mui/material";

import { Button } from "./primitives";
import { selectControl } from "./selectControl";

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
  RowsPerPage,
});
