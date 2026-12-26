/** The toolbar's filters control, drawn with Radix's button. */
import {
  createFiltersControl,
  type KitFiltersButtonProps,
  mergeRefs,
} from "@adapttable/react/adapter";
import { Badge, Button as UiButton } from "@radix-ui/themes";
import { forwardRef } from "react";

import { FiltersIcon } from "../icons";
import { useAccentColor } from "./accent";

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
  const accent = useAccentColor();
  return (
    <UiButton
      ref={mergeRefs(ref, elementRef)}
      size="2"
      variant="outline"
      color={accent}
      aria-expanded={expanded}
      data-adapttable-part="filters-button"
      data-active={open || undefined}
      onPointerDown={onPointerDown}
      onClick={onClick}
      {...target}
    >
      <span data-adapttable-part="filters-icon" style={INLINE_FLEX}>
        <FiltersIcon />
      </span>
      {label}
      {count > 0 && (
        <Badge
          color={accent}
          radius="full"
          data-adapttable-part="filters-count"
        >
          {count}
        </Badge>
      )}
    </UiButton>
  );
});

/** The button and the popover that opens from it. */
export const FiltersControl = /* @__PURE__ */ createFiltersControl({
  FiltersButton,
  filtersPopover: "wrap",
});
