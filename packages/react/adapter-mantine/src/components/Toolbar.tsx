/** The toolbar, drawn by the binding with Mantine's controls. */
import {
  createToolbar,
  type KitButtonProps,
  type KitFiltersButtonProps,
  type KitRowsPerPageProps,
  type KitToolbarFrameProps,
  mergeRefs,
} from "@adapttable/react/adapter";
import {
  Badge,
  Button as MantineButton,
  Group,
  Select,
  Text,
} from "@mantine/core";
import { type ButtonHTMLAttributes, forwardRef, type Ref } from "react";

import { FiltersIcon } from "../icons";

/** Search on one side, the controls on the other. */
function Frame({ start, search, controls }: Readonly<KitToolbarFrameProps>) {
  return (
    <Group gap="sm" justify="space-between" align="center">
      {start}
      {search}
      <Group gap="xs" align="center">
        {controls}
      </Group>
    </Group>
  );
}

const NO_PORTAL = { withinPortal: false } as const;

/**
 * The toolbar's button: default, or light for add-row. While busy it shows
 * Mantine's own loader, which reads as "working" rather than as switched off.
 */
export function Button({
  elementRef,
  variant,
  tone: _tone,
  justify: _justify,
  fullWidth: _fullWidth,
  busy,
  ...rest
}: Readonly<KitButtonProps>) {
  return (
    <MantineButton
      ref={elementRef}
      type="button"
      size="sm"
      variant={variant === "filled" ? "light" : "default"}
      loading={busy}
      {...rest}
    />
  );
}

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

function RowsPerPage({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitRowsPerPageProps>) {
  return (
    <Group gap="xs" align="center">
      <Text fz="xs" c="dimmed">
        {label}
      </Text>
      <Select
        aria-label={label}
        data-adapttable-part="rows-per-page"
        data={options.map((size) => ({
          value: String(size),
          label: String(size),
        }))}
        value={String(value)}
        onChange={(next) => onValueChange(Number(next))}
        size="sm"
        w={80}
        allowDeselect={false}
        comboboxProps={NO_PORTAL}
      />
    </Group>
  );
}

/** The toolbar: search, sort, filters, menus, extras and page size. */
export const Toolbar = /* @__PURE__ */ createToolbar({
  Frame,
  Button,
  FiltersButton,
  filtersPopover: "wrap",
  RowsPerPage,
});
