/** The sort choice beside the cards, drawn with native controls. */
import {
  createSortChoice,
  type KitToolbarSortProps,
} from "@adapttable/react/adapter";

import { useClassNames } from "./classNamesContext";
import { Button } from "./Toolbar";

/** The sort-by choice, labelled, with an empty option to stop sorting. */
function SortSelect({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitToolbarSortProps>) {
  return (
    <label>
      {label}{" "}
      <select
        aria-label={label}
        data-adapttable-part="sort-select"
        className={useClassNames().sortSelect}
        value={value}
        onChange={(event) =>
          onValueChange(event.currentTarget.value || undefined)
        }
      >
        <option value="">—</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The sort choice: the column, and on cards its direction. */
export const SortChoice = /* @__PURE__ */ createSortChoice({
  SortSelect,
  Button,
});
