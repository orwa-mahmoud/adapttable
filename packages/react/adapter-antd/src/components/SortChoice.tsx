/** The sort choice beside the cards, drawn with Ant Design's controls. */
import {
  createSortChoice,
  type KitToolbarSortProps,
} from "@adapttable/react/adapter";
import { Select } from "antd";

import { Button } from "./Toolbar";

const SORT_SELECT = { minWidth: 128 } as const;

function SortSelect({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitToolbarSortProps>) {
  return (
    <Select
      style={SORT_SELECT}
      aria-label={label}
      data-adapttable-part="sort-select"
      placeholder={label}
      allowClear
      value={value || undefined}
      options={options.map((option) => ({
        value: option.value,
        label: option.label,
      }))}
      onChange={(next?: string) => onValueChange(next)}
    />
  );
}

/** The sort choice: the column, and on cards its direction. */
export const SortChoice = /* @__PURE__ */ createSortChoice({
  SortSelect,
  Button,
});
