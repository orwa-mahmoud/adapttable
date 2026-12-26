import {
  COLUMN_HEADER_RENAME,
  COLUMN_MENU,
  columnMenuOver,
  type ColumnMenuSlotProps,
  extendFeature,
  NATIVE_PINS_LAYOUT_RENDER,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import type { ColumnMenuOptions } from "@adapttable/react/features";

import { ColumnHeaderRename } from "./components/ColumnHeaderRename";
import { ColumnMenu } from "./components/ColumnMenu";

function ColumnMenuSlot(props: Readonly<ColumnMenuSlotProps<unknown>>) {
  return <ColumnMenu {...props} />;
}

const DRAWS = [
  /* @__PURE__ */ slotRender(COLUMN_MENU, (props) => (
    <ColumnMenuSlot {...props} />
  )),
  /* @__PURE__ */ slotRender(COLUMN_HEADER_RENAME, (props) => (
    <ColumnHeaderRename {...props} />
  )),
];

/**
 * The Columns menu, drawn with Ant Design's own button and popover.
 *
 * Concatenate onto the core live render — replacing `renders` would drop
 * `COLUMN_LAYOUT_LIVE`.
 *
 * @public
 */
export function columnMenu(options?: ColumnMenuOptions): StaticTableFeature {
  return extendFeature(
    columnMenuOver(NATIVE_PINS_LAYOUT_RENDER, options),
    DRAWS
  );
}
