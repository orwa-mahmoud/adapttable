/** The search field, drawn with a native input. */
import { type KitToolbarSearchProps } from "@adapttable/react/adapter";
import { type CSSProperties } from "react";

import { useClassNames } from "./classNamesContext";
import { SearchIcon } from "./icons";

const INLINE_FLEX: CSSProperties = { display: "inline-flex" };
const SEARCH_FIELD: CSSProperties = {
  flex: "1 1 200px",
  minWidth: "min(200px, 100%)",
  display: "inline-flex",
  alignItems: "center",
};

const SEARCH_INPUT: CSSProperties = { flex: 1, minWidth: 0 };

/** The toolbar's search field. */
export function SearchField({ input }: Readonly<KitToolbarSearchProps>) {
  const classNames = useClassNames();
  return (
    <span
      data-adapttable-part="search-field"
      className={classNames.searchField}
      style={SEARCH_FIELD}
    >
      <span
        data-adapttable-part="search-icon"
        className={classNames.searchIcon}
        style={INLINE_FLEX}
      >
        <SearchIcon size={14} />
      </span>
      <input
        {...input}
        data-adapttable-part="search"
        className={classNames.search}
        style={SEARCH_INPUT}
      />
    </span>
  );
}
