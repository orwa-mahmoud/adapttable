/** The toolbar, laid out by the binding and drawn with Radix's controls. */
import {
  createToolbar,
  type KitButtonProps,
  type KitFiltersButtonProps,
  type KitRowsPerPageProps,
  type KitToolbarFrameProps,
  type KitToolbarSearchProps,
  type KitToolbarSortProps,
  mergeRefs,
  SearchIcon,
} from "@adapttable/react/adapter";
import {
  Badge,
  Box,
  Button as UiButton,
  Flex,
  TextField,
} from "@radix-ui/themes";
import { createContext, forwardRef, useContext } from "react";

import { FiltersIcon } from "../icons";
import { useAccentColor } from "./accent";
import { NativeSelect } from "./primitives";

/** Name the actual input wrapper owned by the kit. */
function nameSearchField(input: HTMLInputElement | null): void {
  input?.parentElement?.setAttribute("data-adapttable-part", "search-field");
}

/** The host's class for the toolbar, handed to its frame. */
export const ToolbarClassName = /* @__PURE__ */ createContext<
  string | undefined
>(undefined);

function Frame({ start, search, controls }: Readonly<KitToolbarFrameProps>) {
  const className = useContext(ToolbarClassName);
  return (
    <Flex
      data-adapttable-part="toolbar"
      gap="2"
      wrap="wrap"
      justify="between"
      align="center"
      className={className}
    >
      {start}
      {search}
      <Flex gap="2" wrap="wrap" align="center">
        {controls}
      </Flex>
    </Flex>
  );
}

const SEARCH_BOX = { flex: 1, minWidth: 160, maxWidth: 360 } as const;

function Search({ input }: Readonly<KitToolbarSearchProps>) {
  return (
    <Box style={SEARCH_BOX}>
      <TextField.Root
        data-adapttable-part="search"
        ref={nameSearchField}
        size="2"
        aria-label={input["aria-label"]}
        type="search"
        value={input.value}
        placeholder={input.placeholder}
        onChange={input.onChange}
      >
        <TextField.Slot side="left" data-adapttable-part="search-icon">
          <SearchIcon />
        </TextField.Slot>
      </TextField.Root>
    </Box>
  );
}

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

/** The toolbar's buttons: outlined; add-row solid in the table's accent. */
const Button = /* @__PURE__ */ forwardRef<HTMLButtonElement, KitButtonProps>(
  function Button(
    {
      elementRef,
      variant,
      tone: _tone,
      fullWidth: _fullWidth,
      justify: _justify,
      busy,
      ...rest
    },
    ref
  ) {
    const accent = useAccentColor();
    return (
      <UiButton
        ref={mergeRefs(ref, elementRef)}
        type="button"
        size="2"
        variant={variant === "filled" ? "solid" : "outline"}
        color={variant === "filled" ? accent : undefined}
        loading={busy}
        {...rest}
      />
    );
  }
);

const INLINE_FLEX = { display: "inline-flex" } as const;

const FiltersButton = /* @__PURE__ */ forwardRef<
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

function RowsPerPage({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitRowsPerPageProps>) {
  return (
    <NativeSelect
      size="2"
      width="90px"
      aria-label={label}
      data-adapttable-part="rows-per-page"
      value={String(value)}
      options={options.map((size) => ({
        value: String(size),
        label: String(size),
      }))}
      onValueChange={(next) => onValueChange(Number(next))}
    />
  );
}

/** The toolbar; its frame takes the host's class from `ToolbarClassName`. */
export const Toolbar = /* @__PURE__ */ createToolbar({
  Frame,
  Search,
  SortSelect,
  Button,
  FiltersButton,
  filtersPopover: "wrap",
  RowsPerPage,
});
