/** The search field, drawn with MUI's input. */
import { type KitToolbarSearchProps } from "@adapttable/react/adapter";
import { InputAdornment, TextField } from "@mui/material";

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

const SEARCH_WIDTH = { flex: 1, minWidth: 160, maxWidth: 360 } as const;

/** The toolbar's search field. */
export function SearchField({ input }: Readonly<KitToolbarSearchProps>) {
  return (
    <TextField
      data-adapttable-part="search-field"
      size="small"
      value={input.value}
      placeholder={input.placeholder}
      slotProps={{
        htmlInput: {
          "aria-label": input["aria-label"],
          type: "search",
          "data-adapttable-part": "search",
        },
        input: {
          startAdornment: (
            <InputAdornment position="start" data-adapttable-part="search-icon">
              <SearchIcon />
            </InputAdornment>
          ),
        },
      }}
      onChange={input.onChange}
      sx={SEARCH_WIDTH}
    />
  );
}
