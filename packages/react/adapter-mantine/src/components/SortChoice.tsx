/** The sort choice beside the cards, drawn with Mantine's controls. */
import {
  createSortChoice,
  type KitToolbarSortProps,
} from "@adapttable/react/adapter";
import { Select } from "@mantine/core";

import { Button } from "./Toolbar";

const NO_PORTAL = { withinPortal: false } as const;

function SortSelect({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitToolbarSortProps>) {
  return (
    <Select
      aria-label={label}
      data-adapttable-part="sort-select"
      placeholder={label}
      data={options}
      value={value || null}
      onChange={(next) => onValueChange(next ?? undefined)}
      clearable
      size="sm"
      w={128}
      comboboxProps={NO_PORTAL}
    />
  );
}

/** The sort choice: the column, and on cards its direction. */
export const SortChoice = /* @__PURE__ */ createSortChoice({
  SortSelect,
  Button,
});
