/**
 * The row-window arithmetic, filled by the window chunk.
 *
 * A plain table's shell reads this slot and never imports the arithmetic.
 * The chunk installs the real functions before a windowed body runs.
 */
import type { windowGroupedEntries } from "@adapttable/core";
import type {
  bodyWindowKind,
  columnWindowPlan,
  estimateBodyItemSize,
  measureWindowScrollMargin,
  readColumnViewport,
  resolveBodyVirtualization,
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
}

let installed: WindowMath | undefined;

/** Remember the arithmetic the window chunk just loaded. */
export function installWindowMath(math: WindowMath): void {
  installed = math;
}

/** The arithmetic, once the window chunk has run. */
export function readWindowMath(): WindowMath | undefined {
  return installed;
}
