import {
  COLUMN_GROUP_TOGGLE,
  extendFeature,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  collapsibleColumnGroups as coreCollapsibleColumnGroups,
  columnGroups as coreColumnGroups,
} from "@adapttable/react/features";

import { withAntdColumnGroups } from "./antdColumnGroups";
import { ColumnGroupToggle } from "./components/kitControls";

const DRAWS = [
  /* @__PURE__ */ slotRender(COLUMN_GROUP_TOGGLE, (props) => (
    <ColumnGroupToggle {...props} />
  )),
];

/**
 * Draw spanning headers over grouped columns, as Ant Design's own nested
 * columns. Without this feature the leaves render under one flat header row.
 *
 * @public
 */
export function columnGroups(): StaticTableFeature {
  return withAntdColumnGroups(coreColumnGroups());
}

/**
 * Collapse a header group, with Ant Design's own chevron.
 *
 * @public
 */
export function collapsibleColumnGroups(): StaticTableFeature {
  return withAntdColumnGroups(
    extendFeature(coreCollapsibleColumnGroups(), DRAWS)
  );
}
