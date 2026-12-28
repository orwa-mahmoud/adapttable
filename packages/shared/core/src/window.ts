/**
 * `@adapttable/core/window`: what only a windowed body runs. Its arithmetic,
 * its lines of cards, its measuring and its print observation.
 *
 * Internal to AdaptTable packages. A binding loads its window on demand, and
 * a bundler places whole package files, so this entry ships as one file with
 * its dependencies inside: nothing a first load reads shares it.
 * `@adapttable/core/binding` exports the same names for a host that windows
 * a list of its own.
 *
 * @packageDocumentation
 */
export type { VirtualizeInput } from "./features/coreFeatures";
export {
  type CardGrid,
  observeCardGrid,
  ONE_CARD_PER_LINE,
  sameCardGrid,
} from "./virtual/cardGridReader";
export {
  type CardLine,
  cardLineEstimate,
  type CardLineItem,
  type CardLineMark,
  cardLineMark,
  cardLineMeasure,
  cardLineOf,
  cardLineOverscan,
  cardLineWindow,
  cardRowWindow,
  lastCardLineItem,
  planCardLines,
} from "./virtual/cardLines";
export { observeTablePrint } from "./virtual/nativePrint";
export {
  type MeasuringVirtualizer,
  RowPairMeasureController,
  shownItemSize,
  trimItemSizes,
} from "./virtual/rowMeasurement";
export type { RowPairMeasurer } from "./virtual/rowPairModel";
export type {
  KeyedVirtualization,
  TableVirtualization,
  VirtualItemMeta,
  VirtualTableRow,
} from "./virtual/virtualTableModel";
export {
  asSizeEstimator,
  type BodyWindowKind,
  bodyWindowKind,
  columnScrollTarget,
  type ColumnViewport,
  type ColumnWindowPlan,
  columnWindowPlan,
  coreVirtualize,
  EndReachedLatch,
  keyedWindow,
  materializeWindowRows,
  measureWindowScrollMargin,
  readColumnViewport,
  resolveBodyVirtualization,
  rowWindow,
  virtualItemMeta,
  type VirtualizeFeature,
  virtualizeIgnoredOnPage,
  type WindowableBody,
  type WindowedColumn,
  windowGroupedEntries,
  type WindowVirtualizer,
} from "./virtual/windowMath";
