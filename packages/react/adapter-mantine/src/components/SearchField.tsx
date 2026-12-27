/** The search field, drawn with Mantine's input. */
import { type KitToolbarSearchProps } from "@adapttable/react/adapter";
import { TextInput } from "@mantine/core";

import { SearchIcon } from "../icons";

const SEARCH_WIDTH = { flex: 1, minWidth: 160, maxWidth: 360 } as const;

const SEARCH_ICON_PART = {
  section: { "data-adapttable-part": "search-icon" },
} as const;

const SEARCH_FIELD_PART = { "data-adapttable-part": "search-field" } as const;

/** The toolbar's search field. */
export function SearchField({ input }: Readonly<KitToolbarSearchProps>) {
  return (
    <TextInput
      {...input}
      data-adapttable-part="search"
      wrapperProps={SEARCH_FIELD_PART}
      attributes={SEARCH_ICON_PART}
      leftSection={<SearchIcon size={14} />}
      size="sm"
      style={SEARCH_WIDTH}
    />
  );
}
