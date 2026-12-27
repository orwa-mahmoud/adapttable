import {
  COLUMN_HEADER_RENAME,
  COLUMN_MENU,
  type ColumnHeaderRenameSlotProps,
  type ColumnMenuSlotProps,
  extendFeature,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  columnMenu as core,
  type ColumnMenuOptions,
} from "@adapttable/react/features";

import { ColumnHeaderRename } from "./components/ColumnHeaderRename";
import { ColumnMenu } from "./components/ColumnMenu";

function ColumnMenuSlot(props: Readonly<ColumnMenuSlotProps<unknown>>) {
  return <ColumnMenu {...props} />;
}

function ColumnHeaderRenameSlot(props: Readonly<ColumnHeaderRenameSlotProps>) {
  return <ColumnHeaderRename {...props} />;
}

const DRAWS = [
  /* @__PURE__ */ slotRender(COLUMN_MENU, (props) => (
    <ColumnMenuSlot {...props} />
  )),
  /* @__PURE__ */ slotRender(COLUMN_HEADER_RENAME, (props) => (
    <ColumnHeaderRenameSlot {...props} />
  )),
];

/**
 * The Columns menu, drawn with Chakra UI's own button and popover.
 *
 * Concatenate onto the core live render — replacing `renders` would drop
 * `COLUMN_LAYOUT_LIVE`.
 *
 * @public
 */
export function columnMenu(options?: ColumnMenuOptions): StaticTableFeature {
  return extendFeature(core(options), DRAWS);
}
