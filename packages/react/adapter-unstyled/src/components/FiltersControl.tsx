/** The toolbar's filters control, drawn with a native button. */
import {
  createFiltersControl,
  type KitFiltersButtonProps,
} from "@adapttable/react/adapter";
import type { CSSProperties } from "react";

import { useClassNames } from "./classNamesContext";
import { FiltersIcon } from "./icons";
import { NO_WRAP } from "./noWrap";

const INLINE_FLEX: CSSProperties = { display: "inline-flex" };

/** The button, with the number of active filters beside its caption. */
export function FiltersButton({
  elementRef,
  label,
  count,
  expanded,
  open,
  onPointerDown,
  onClick,
}: Readonly<KitFiltersButtonProps>) {
  const classNames = useClassNames();
  return (
    <button
      ref={elementRef}
      type="button"
      aria-expanded={expanded}
      data-active={open || undefined}
      data-adapttable-part="filters-button"
      className={classNames.filtersButton}
      style={NO_WRAP}
      onPointerDown={onPointerDown}
      onClick={onClick}
    >
      <span
        data-adapttable-part="filters-icon"
        className={classNames.filtersIcon}
        style={INLINE_FLEX}
      >
        <FiltersIcon />
      </span>
      {label}
      {count > 0 && (
        <span
          data-adapttable-part="filters-count"
          className={classNames.filtersCount}
        >
          {count}
        </span>
      )}
    </button>
  );
}

/** The button and the popover that opens from it. */
export const FiltersControl = /* @__PURE__ */ createFiltersControl({
  FiltersButton,
  filtersPopover: "wrap",
});
