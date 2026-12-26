/** The toolbar, laid out by the binding and drawn with Chakra's controls. */
import {
  createToolbar,
  type KitRowsPerPageProps,
  type KitToolbarFrameProps,
} from "@adapttable/react/adapter";
import { HStack } from "@chakra-ui/react";
import { createContext, useContext } from "react";

import { useAccentColor } from "./accent";
import { buttonOfSize } from "./kitPrimitives";
import { NativeSelect } from "./primitives";

/** The host's class for the toolbar, handed to its frame. */
export const ToolbarClassName = /* @__PURE__ */ createContext<
  string | undefined
>(undefined);

function Frame({ start, search, controls }: Readonly<KitToolbarFrameProps>) {
  const className = useContext(ToolbarClassName);
  return (
    <HStack
      data-adapttable-part="toolbar"
      gap={2}
      flexWrap="wrap"
      rowGap={2}
      justify="space-between"
      align="center"
      className={className}
    >
      {start}
      {search}
      <HStack gap={2} flexWrap="wrap" rowGap={2} align="center">
        {controls}
      </HStack>
    </HStack>
  );
}

/** The toolbar's buttons: small; add-row (filled) in the table's accent. */
export const Button = /* @__PURE__ */ buttonOfSize("sm", useAccentColor);

function RowsPerPage({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitRowsPerPageProps>) {
  return (
    <NativeSelect
      size="sm"
      w="90px"
      aria-label={label}
      data-adapttable-part="rows-per-page"
      value={value}
      onChange={(event) => onValueChange(Number(event.target.value))}
    >
      {options.map((size) => (
        <option key={size} value={size}>
          {size}
        </option>
      ))}
    </NativeSelect>
  );
}

/** The toolbar; its frame takes the host's class from `ToolbarClassName`. */
export const Toolbar = /* @__PURE__ */ createToolbar({
  Frame,
  Button,
  RowsPerPage,
});
