/** The toolbar, laid out by the binding and drawn with native controls. */
import {
  createToolbar,
  type KitButtonProps,
  type KitRowsPerPageProps,
  type KitToolbarFrameProps,
} from "@adapttable/react/adapter";
import { forwardRef } from "react";

import { useClassNames, useClassOfPart } from "./classNamesContext";
import { Button as NativeButton } from "./kitPrimitives";
import { NO_WRAP } from "./noWrap";

/** The regions in order; the toolbar element itself is the table's. */
function Frame({ start, search, controls }: Readonly<KitToolbarFrameProps>) {
  return (
    <>
      {start}
      {search}
      {controls}
    </>
  );
}

/** The toolbar's buttons; add-row keeps its caption on one line. */
export const Button = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  KitButtonProps
>(function Button(props, ref) {
  const part = props["data-adapttable-part"];
  return (
    <NativeButton
      ref={ref}
      className={useClassOfPart(part)}
      style={part === "add-row" ? NO_WRAP : undefined}
      {...props}
    />
  );
});

/** The rows-per-page choice, labelled. */
export function RowsPerPage({
  label,
  value,
  options,
  onValueChange,
}: Readonly<KitRowsPerPageProps>) {
  return (
    <label>
      {label}{" "}
      <select
        aria-label={label}
        data-adapttable-part="rows-per-page"
        className={useClassNames().rowsPerPage}
        value={value}
        onChange={(event) => onValueChange(Number(event.currentTarget.value))}
      >
        {options.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The toolbar, with native controls. */
export const Toolbar = /* @__PURE__ */ createToolbar({
  Frame,
  Button,
  RowsPerPage,
});
