/**
 * Desktop table assembly.
 *
 * Row wiring, sticky placement and header leaves live in their own modules.
 * This file re-exports them so existing imports keep the same names.
 */

export type { DesktopBodySlotsInput } from "./desktopBodySlots";
export { desktopBodySlots, desktopFlatBodySlots } from "./desktopBodySlots";
export type {
  DesktopHeaderLeafContext,
  LeafColumn,
  LeafSortProps,
} from "./desktopHeader";
export {
  absoluteColumnIndex,
  columnHeaderControllerFor,
  desktopHeaderLeaf,
  headerSortDir,
} from "./desktopHeader";
export type {
  DesktopRowPinPart,
  DesktopRowWiringArgs,
  DesktopRowWiringContext,
  DesktopRowWiringModel,
  WiringReorder,
} from "./desktopRowModel";
export {
  DESKTOP_ROW_WIRING_KEYS,
  desktopRowDomProps,
  desktopRowWiring,
  desktopRowWiringEqual,
} from "./desktopRowModel";
export type { DesktopStickyPlan } from "./desktopSticky";
export {
  desktopEdgeBodyStyle,
  desktopEdgeHeadStyle,
  desktopHeadCellStyle,
  desktopPinEdges,
  desktopStickyPlan,
  desktopTableStyle,
} from "./desktopSticky";
