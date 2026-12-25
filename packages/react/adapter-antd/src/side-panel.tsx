import {
  createAdapterFeature,
  SIDE_PANEL,
  slotRender,
} from "@adapttable/react/adapter";
import { sidePanel as core } from "@adapttable/react/features";

import { SidePanel } from "./components/SidePanel";

/**
 * A panel docked beside the table, drawn with Ant Design's own surface and tabs.
 *
 * @public
 */
export const sidePanel = /* @__PURE__ */ createAdapterFeature(
  core,
  /* @__PURE__ */ slotRender(SIDE_PANEL, (props) => <SidePanel {...props} />)
);
