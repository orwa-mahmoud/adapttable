import {
  extendFeature,
  SIDE_PANEL,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  sidePanel as core,
  type SidePanelOptions,
} from "@adapttable/react/features";

import { SidePanel } from "./components/SidePanel";

const DRAWS = [
  /* @__PURE__ */ slotRender(SIDE_PANEL, (props) => <SidePanel {...props} />),
];

/**
 * A panel docked beside the table, drawn with MUI's own surface and tabs.
 *
 * @public
 */
export function sidePanel(options: SidePanelOptions): StaticTableFeature {
  return extendFeature(core(options), DRAWS);
}
