/** The sort choice beside the cards, drawn with Chakra UI's controls. */
import {
  createSortChoice,
  type KitToolbarSortProps,
} from "@adapttable/react/adapter";

import { NativeSelect } from "./primitives";
import { Button } from "./Toolbar";

function SortSelect({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitToolbarSortProps>) {
  return (
    <NativeSelect
      size="sm"
      w="128px"
      aria-label={label}
      data-adapttable-part="sort-select"
      placeholder={label}
      value={value}
      onChange={(event) => onValueChange(event.target.value || undefined)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </NativeSelect>
  );
}

/** The sort choice: the column, and on cards its direction. */
export const SortChoice = /* @__PURE__ */ createSortChoice({
  SortSelect,
  Button,
});
