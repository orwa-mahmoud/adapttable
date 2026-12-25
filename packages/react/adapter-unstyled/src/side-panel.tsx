import {
  createAdapterFeature,
  SIDE_PANEL,
  type SidePanelChromeProps,
  slotRender,
} from "@adapttable/react/adapter";
import { sidePanel as core } from "@adapttable/react/features";

import { useClassNames } from "./components/classNamesContext";
import { SidePanel } from "./components/SidePanel";

function SidePanelSlot(props: Readonly<Omit<SidePanelChromeProps, "slots">>) {
  const classNames = useClassNames();
  return <SidePanel {...props} classNames={classNames} />;
}

/**
 * A panel docked beside the table, drawn with native controls surface and tabs.
 *
 * @public
 */
export const sidePanel = /* @__PURE__ */ createAdapterFeature(
  core,
  /* @__PURE__ */ slotRender(SIDE_PANEL, (props) => (
    <SidePanelSlot {...props} />
  ))
);
