import {
  createAdapterFeature,
  slotRender,
  STATUS_BAR,
} from "@adapttable/react/adapter";
import {
  selectionStats as coreSelectionStats,
  statusBar as coreStatusBar,
} from "@adapttable/react/features";

import { StatusBar } from "./components/StatusBar";

/**
 * The Ant Design strip, offered by whichever of the two features is composed.
 * The slot is single, so a table that composes both draws it once.
 */
const STRIP = /* @__PURE__ */ slotRender(STATUS_BAR, (props) => (
  <StatusBar {...props} />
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
