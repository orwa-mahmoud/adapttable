import {
  createAdapterFeature,
  slotRender,
  STATUS_BAR,
  type StatusBarChromeProps,
} from "@adapttable/react/adapter";
import {
  selectionStats as coreSelectionStats,
  statusBar as coreStatusBar,
} from "@adapttable/react/features";

import { useClassNames } from "./components/classNamesContext";
import { StatusBar } from "./components/StatusBar";

function StatusSlot(props: Readonly<Omit<StatusBarChromeProps, "slots">>) {
  const classNames = useClassNames();
  return <StatusBar {...props} classNames={classNames} />;
}

/**
 * The status strip, offered by whichever of the two features is composed.
 * The slot is single, so a table that composes both draws it once.
 */
const STRIP = /* @__PURE__ */ slotRender(STATUS_BAR, (props) => (
  <StatusSlot {...props} />
));

/**
 * A footer strip of row, page and selection figures.
 *
 * @public
 */
export const statusBar = /* @__PURE__ */ createAdapterFeature(
  coreStatusBar,
  STRIP
);

/**
 * Aggregate figures for a multi-cell selection, shown in that same strip.
 *
 * @public
 */
export const selectionStats = /* @__PURE__ */ createAdapterFeature(
  coreSelectionStats,
  STRIP
);
