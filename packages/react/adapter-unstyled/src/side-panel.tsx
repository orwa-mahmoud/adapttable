import {
  extendFeature,
  SIDE_PANEL,
  type SidePanelChromeProps,
  slotRender,
  type StaticTableFeature,
} from "@adapttable/react/adapter";
import {
  sidePanel as core,
  type SidePanelOptions,
} from "@adapttable/react/features";

import { useClassNames } from "./components/classNamesContext";
import { SidePanel } from "./components/SidePanel";

function SidePanelSlot(props: Readonly<Omit<SidePanelChromeProps, "slots">>) {
  const classNames = useClassNames();
  return <SidePanel {...props} classNames={classNames} />;
}

const DRAWS = [
  /* @__PURE__ */ slotRender(SIDE_PANEL, (props) => (
    <SidePanelSlot {...props} />
  )),
];

/**
 * A panel docked beside the table, drawn with native controls surface and tabs.
 *
 * @public
 */
export function sidePanel(options: SidePanelOptions): StaticTableFeature {
  return extendFeature(core(options), DRAWS);
}
