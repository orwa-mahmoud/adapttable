import {
  COLUMN_GROUP_TOGGLE,
  extendFeature,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import { collapsibleColumnGroups as core } from "@adapttable/react/features";

export { columnGroups } from "@adapttable/react/features";

import { ColumnGroupToggle } from "./components/kitControls";

const DRAWS = [
  /* @__PURE__ */ slotRender(COLUMN_GROUP_TOGGLE, (props) => (
    <ColumnGroupToggle {...props} />
  )),
];

/**
 * Collapse a header group, with Ant Design's own chevron.
 *
 * @public
 */
export function collapsibleColumnGroups(): StaticTableFeature {
  return extendFeature(core(), DRAWS);
}
