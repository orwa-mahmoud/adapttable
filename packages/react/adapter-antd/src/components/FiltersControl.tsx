/** The toolbar's filters control, drawn with antd's button. */
import {
  createFiltersControl,
  type KitFiltersButtonProps,
  mergeRefs,
} from "@adapttable/react/adapter";
import { Badge, Button as AntButton } from "antd";
import { forwardRef } from "react";

import { FiltersIcon } from "../icons";

const INLINE_FLEX = { display: "inline-flex" } as const;

/** The button, with the number of active filters beside its caption. */
export const FiltersButton = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  KitFiltersButtonProps
>(function FiltersButton(
  {
    elementRef,
    label,
    count,
    expanded,
    open,
    onPointerDown,
    onClick,
    ...target
  },
  ref
) {
  return (
    <Badge count={count} size="small">
      <AntButton
        ref={mergeRefs(ref, elementRef)}
        icon={
          <span data-adapttable-part="filters-icon" style={INLINE_FLEX}>
            <FiltersIcon size={16} />
          </span>
        }
        aria-expanded={expanded}
        data-adapttable-part="filters-button"
        data-active={open || undefined}
        onPointerDown={onPointerDown}
        onClick={onClick}
        {...target}
      >
        {label}
      </AntButton>
    </Badge>
  );
});

/** The button and the popover that opens from it. */
export const FiltersControl = /* @__PURE__ */ createFiltersControl({
  FiltersButton,
  filtersPopover: "wrap",
});
