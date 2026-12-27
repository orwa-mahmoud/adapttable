/** The sort choice beside the cards, drawn with Radix UI's controls. */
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
      size="2"
      width="128px"
      aria-label={label}
      data-adapttable-part="sort-select"
      placeholder={label}
      value={value}
      // The kit's select has no empty option of its own; this one clears
      // the sort.
      options={[{ value: "", label }, ...options]}
      onValueChange={(next) => onValueChange(next || undefined)}
    />
  );
}

/** The sort choice: the column, and on cards its direction. */
export const SortChoice = /* @__PURE__ */ createSortChoice({
  SortSelect,
  Button,
});
