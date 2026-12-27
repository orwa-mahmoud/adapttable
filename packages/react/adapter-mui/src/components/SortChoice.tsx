/** The sort choice beside the cards, drawn with MUI's controls. */
import {
  createSortChoice,
  type KitToolbarSortProps,
} from "@adapttable/react/adapter";
import { MenuItem, TextField } from "@mui/material";

import { Button } from "./primitives";
import { selectControl } from "./selectControl";

const SORT_SELECT = /* @__PURE__ */ selectControl({
  "data-adapttable-part": "sort-select",
});

function SortSelect({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitToolbarSortProps>) {
  return (
    <TextField
      select
      size="small"
      label={label}
      value={value}
      onChange={(event) => onValueChange(event.target.value || undefined)}
      slotProps={SORT_SELECT}
      sx={{ minWidth: 128 }}
    >
      <MenuItem value="">—</MenuItem>
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

/** The sort choice: the column, and on cards its direction. */
export const SortChoice = /* @__PURE__ */ createSortChoice({
  SortSelect,
  Button,
});
