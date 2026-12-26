/** The toolbar, laid out by the binding and drawn with Radix's controls. */
import {
  createToolbar,
  type KitButtonProps,
  type KitRowsPerPageProps,
  type KitToolbarFrameProps,
  mergeRefs,
} from "@adapttable/react/adapter";
import { Button as UiButton, Flex } from "@radix-ui/themes";
import { createContext, forwardRef, useContext } from "react";

import { useAccentColor } from "./accent";
import { NativeSelect } from "./primitives";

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

/** The toolbar's buttons: outlined; add-row solid in the table's accent. */
export const Button = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  KitButtonProps
>(function Button(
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
  Button,
  RowsPerPage,
});
