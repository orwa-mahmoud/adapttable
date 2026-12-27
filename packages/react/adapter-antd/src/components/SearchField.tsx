/** The search field, drawn with Ant Design's input. */
import { type KitToolbarSearchProps } from "@adapttable/react/adapter";
import { Input, type InputRef } from "antd";

import { SearchIcon } from "../icons";

const SEARCH_BOX = { flex: 1, minWidth: 160, maxWidth: 360 } as const;

/** Names the wrapper and the icon antd draws around its input. */
function nameSearchParts(input: InputRef | null): void {
  if (input?.nativeElement) {
    input.nativeElement.dataset.adapttablePart = "search-field";
  }
  const icon = input?.input?.previousElementSibling;
  if (icon instanceof HTMLElement) {
    icon.dataset.adapttablePart = "search-icon";
  }
}

/** The toolbar's search field. */
export function SearchField({ input }: Readonly<KitToolbarSearchProps>) {
  return (
    <Input
      type="search"
      data-adapttable-part="search"
      ref={nameSearchParts}
      allowClear
      prefix={<SearchIcon size={14} />}
      style={SEARCH_BOX}
      aria-label={input["aria-label"]}
      value={input.value}
      placeholder={input.placeholder}
      onChange={input.onChange}
    />
  );
}
