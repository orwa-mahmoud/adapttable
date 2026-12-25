/** The search field, drawn with Radix UI's input. */
import {
  type KitToolbarSearchProps,
  SearchIcon,
} from "@adapttable/react/adapter";
import { Box, TextField } from "@radix-ui/themes";

/** Name the actual input wrapper owned by the kit. */
function nameSearchField(input: HTMLInputElement | null): void {
  input?.parentElement?.setAttribute("data-adapttable-part", "search-field");
}

const SEARCH_BOX = { flex: 1, minWidth: 160, maxWidth: 360 } as const;

/** The toolbar's search field. */
export function SearchField({ input }: Readonly<KitToolbarSearchProps>) {
  return (
    <Box style={SEARCH_BOX}>
      <TextField.Root
        data-adapttable-part="search"
        ref={nameSearchField}
        size="2"
        aria-label={input["aria-label"]}
        type="search"
        value={input.value}
        placeholder={input.placeholder}
        onChange={input.onChange}
      >
        <TextField.Slot side="left" data-adapttable-part="search-icon">
          <SearchIcon />
        </TextField.Slot>
      </TextField.Root>
    </Box>
  );
}
