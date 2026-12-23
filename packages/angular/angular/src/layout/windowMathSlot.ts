/**
 * The row-window arithmetic, filled by the window chunk.
 *
 * A plain table's shell reads this slot and never imports the arithmetic.
 * The chunk installs the real functions before a windowed body runs.
 */
import type { windowGroupedEntries } from "@adapttable/core";
import type {
  bodyWindowKind,
  cardLineEstimate,
  cardLineMark,
  cardLineMeasure,
  cardLineOf,
  cardLineOverscan,
  cardLineWindow,
  cardRowWindow,
  columnWindowPlan,
  estimateBodyItemSize,
  lastCardLineItem,
  measureWindowScrollMargin,
  observeCardGrid,
  planCardLines,
  readColumnViewport,
  resolveBodyVirtualization,
  sameCardGrid,
  virtualizeIgnoredOnPage,
  withSourceIndices,
} from "@adapttable/core/binding";

/** The arithmetic a windowed body calls. Absent until the window chunk runs. */
export interface WindowMath {
  readonly virtualizeIgnoredOnPage: typeof virtualizeIgnoredOnPage;
  readonly estimateBodyItemSize: typeof estimateBodyItemSize;
  readonly bodyWindowKind: typeof bodyWindowKind;
  readonly resolveBodyVirtualization: typeof resolveBodyVirtualization;
  readonly windowGroupedEntries: typeof windowGroupedEntries;
  readonly withSourceIndices: typeof withSourceIndices;
  readonly measureWindowScrollMargin: typeof measureWindowScrollMargin;
  readonly readColumnViewport: typeof readColumnViewport;
  readonly columnWindowPlan: typeof columnWindowPlan;
  /** A card list windowed by the lines its grid draws. */
  readonly observeCardGrid: typeof observeCardGrid;
  readonly sameCardGrid: typeof sameCardGrid;
  readonly planCardLines: typeof planCardLines;
  readonly cardLineEstimate: typeof cardLineEstimate;
  readonly cardLineOverscan: typeof cardLineOverscan;
  readonly cardLineOf: typeof cardLineOf;
  readonly cardLineWindow: typeof cardLineWindow;
  readonly cardRowWindow: typeof cardRowWindow;
  readonly cardLineMeasure: typeof cardLineMeasure;
  readonly cardLineMark: typeof cardLineMark;
  readonly lastCardLineItem: typeof lastCardLineItem;
}

const WINDOW_MATH_SLOT = Symbol.for("@adapttable/angular/windowMath");

function slotMath(): WindowMath | undefined {
  return (globalThis as Record<symbol, WindowMath | undefined>)[
    WINDOW_MATH_SLOT
  ];
}

/** Remember the arithmetic the window chunk just loaded. */
export function installWindowMath(math: WindowMath): void {
  (globalThis as Record<symbol, WindowMath>)[WINDOW_MATH_SLOT] = math;
}

/** The arithmetic, once the window chunk has run. */
export function readWindowMath(): WindowMath | undefined {
  return slotMath();
}
