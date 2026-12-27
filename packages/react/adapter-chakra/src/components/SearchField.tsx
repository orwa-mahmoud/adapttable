/** The search field, drawn with Chakra UI's input. */
import {
  type KitToolbarSearchProps,
  SearchIcon,
} from "@adapttable/react/adapter";
import { Input, InputGroup } from "@chakra-ui/react";

const SEARCH_ICON_PROPS = {
  "data-adapttable-part": "search-icon",
  "aria-hidden": true,
} as const;

/** The toolbar's search field. */
export function SearchField({ input }: Readonly<KitToolbarSearchProps>) {
  return (
    <InputGroup
      data-adapttable-part="search-field"
      maxW="360px"
      flex="1"
      minW="160px"
      startElement={<SearchIcon />}
      startElementProps={SEARCH_ICON_PROPS}
    >
      <Input
        data-adapttable-part="search"
        size="sm"
        aria-label={input["aria-label"]}
        type="search"
        value={input.value}
        placeholder={input.placeholder}
        onChange={input.onChange}
      />
    </InputGroup>
  );
}
