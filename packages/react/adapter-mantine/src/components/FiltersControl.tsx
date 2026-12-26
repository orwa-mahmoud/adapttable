/** The toolbar's filters control, drawn with Mantine's button. */
import {
  createFiltersControl,
  type KitFiltersButtonProps,
  mergeRefs,
} from "@adapttable/react/adapter";
import { Badge, Button as MantineButton } from "@mantine/core";
import { type ButtonHTMLAttributes, forwardRef, type Ref } from "react";

import { FiltersIcon } from "../icons";

const INLINE_FLEX = { display: "inline-flex" } as const;

/**
 * The filters button, with the active count in a badge. The popover wraps it:
 * it anchors through the forwarded ref and adds its own ARIA (popup, controls,
 * id) on top of the button's.
 */
export const FiltersButton = /* @__PURE__ */ forwardRef(function FiltersButton(
  {
    elementRef,
    label,
    count,
    expanded,
    open,
    onPointerDown,
    onClick,
    ...target
  }: Readonly<
    KitFiltersButtonProps &
      Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof KitFiltersButtonProps>
  >,
  ref: Ref<HTMLButtonElement>
) {
  return (
    <MantineButton
      ref={mergeRefs(ref, elementRef)}
      variant="default"
      size="sm"
      aria-expanded={expanded}
      data-adapttable-part="filters-button"
      data-active={open || undefined}
      leftSection={
        <span data-adapttable-part="filters-icon" style={INLINE_FLEX}>
          <FiltersIcon size={16} />
        </span>
      }
      rightSection={
        count > 0 ? (
          <Badge size="sm" circle data-adapttable-part="filters-count">
            {count}
          </Badge>
        ) : undefined
      }
      onPointerDown={onPointerDown}
      onClick={onClick}
      {...target}
    >
      {label}
    </MantineButton>
  );
});

/** The button and the popover that opens from it. */
export const FiltersControl = /* @__PURE__ */ createFiltersControl({
  FiltersButton,
  filtersPopover: "wrap",
});
