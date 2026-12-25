import {
  COLUMN_HEADER_RENAME,
  COLUMN_MENU,
  createAdapterFeature,
  slotRender,
} from "@adapttable/react/adapter";
import { columnMenu as core } from "@adapttable/react/features";

import { ColumnHeaderRename } from "./components/ColumnHeaderRename";
import { ColumnMenu } from "./components/ColumnMenu";

/**
 * The Columns menu, drawn with Ant Design's own button and popover.
 *
 * @public
 */
export const columnMenu = /* @__PURE__ */ createAdapterFeature(
  core,
  /* @__PURE__ */ slotRender(COLUMN_MENU, (props) => <ColumnMenu {...props} />),
  /* @__PURE__ */ slotRender(COLUMN_HEADER_RENAME, (props) => (
    <ColumnHeaderRename {...props} />
  ))
);
