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
export {
  type CardGrid,
  ONE_CARD_PER_LINE,
  observeCardGrid,
  sameCardGrid,
} from "./virtual/cardGridReader";
export {
  type CardLine,
  type CardLineItem,
  cardLineEstimate,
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
export { RowPairMeasureController } from "./virtual/rowMeasurement";
export {
  EndReachedLatch,
  asSizeEstimator,
  bodyWindowKind,
  columnScrollTarget,
  columnWindowPlan,
  coreVirtualize,
  keyedWindow,
  materializeWindowRows,
  measureWindowScrollMargin,
  readColumnViewport,
  resolveBodyVirtualization,
  rowWindow,
  virtualItemMeta,
  virtualizeIgnoredOnPage,
  windowGroupedEntries,
} from "./virtual/windowMath";
