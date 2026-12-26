/** The toolbar's filters control, drawn with Chakra's button. */
import {
  createFiltersControl,
  type KitFiltersButtonProps,
} from "@adapttable/react/adapter";
import { Badge, Button as ChakraButton } from "@chakra-ui/react";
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
    elementRef: _elementRef,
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
    <ChakraButton
      ref={ref}
      size="sm"
      variant="outline"
      colorPalette={accent}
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
          ms={2}
          colorPalette={accent}
          borderRadius="full"
          data-adapttable-part="filters-count"
        >
          {count}
        </Badge>
      )}
    </ChakraButton>
  );
});

/** The button and the popover that opens from it. */
export const FiltersControl = /* @__PURE__ */ createFiltersControl({
  FiltersButton,
  filtersPopover: "wrap",
});
