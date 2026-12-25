import {
  COLUMN_HEADER_RENAME,
  COLUMN_MENU,
  extendFeature,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  columnMenu as core,
  type ColumnMenuOptions,
} from "@adapttable/react/features";

import { ColumnHeaderRename } from "./components/ColumnHeaderRename";
import { ColumnMenu, type ColumnMenuProps } from "./components/ColumnMenu";

function ColumnMenuSlot(props: Readonly<ColumnMenuProps<unknown>>) {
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
 * The Columns menu, drawn with Radix UI's own button and popover.
 *
 * Concatenate onto the core live render — replacing `renders` would drop
 * `COLUMN_LAYOUT_LIVE`.
 *
 * @public
 */
export function columnMenu(options?: ColumnMenuOptions): StaticTableFeature {
  return extendFeature(core(options), DRAWS);
}
