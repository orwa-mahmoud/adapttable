/**
 * Column layout — `@adapttable/antd/column-layout`.
 *
 * `columnLayout()` applies the layout a table is given and draws no control;
 * `columnLayoutFamily()` is the controls that change one. Its own entry, so a
 * table that imports one member alone loads that member alone.
 */
import {
  columnLayoutOver,
  createAdapterColumnLayoutFamily,
  NATIVE_PINS_LAYOUT_RENDER,
  type StaticTableFeature,
} from "@adapttable/react/adapter";

import { columnMenu } from "./column-menu";
import { fitColumns } from "./fit-columns";
import { resizableColumns } from "./resizable-columns";

/**
 * Apply the column layout a table is given: the hidden columns, order, pins
 * and widths of `columnLayout` or `defaultColumnLayout`. It draws no control.
 *
 * @public
 */
export function columnLayout(): StaticTableFeature {
  return columnLayoutOver(NATIVE_PINS_LAYOUT_RENDER);
}

/**
 * All of column layout — the columns menu, resizing and fitting — with this
 * kit's controls, passed to `features` as one entry.
 *
 * @public
 */
export const columnLayoutFamily =
  /* @__PURE__ */ createAdapterColumnLayoutFamily({
    columnMenu,
    resizableColumns,
    fitColumns,
  });
