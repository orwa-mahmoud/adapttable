/**
 * What a windowed body runs, filled by the window chunk.
 *
 * A plain table's shell reads this slot and never imports the code. The chunk
 * installs the real functions before a windowed body runs.
 */
import type {
  cardLineMark,
  columnWindowPlan,
  measureWindowScrollMargin,
  readColumnViewport,
  virtualizeIgnoredOnPage,
} from "@adapttable/core/binding";

import type { windowedBody } from "./windowedBody";

/** The code a windowed body calls. Absent until the window chunk runs. */
export interface WindowMath {
  readonly virtualizeIgnoredOnPage: typeof virtualizeIgnoredOnPage;
  readonly windowedBody: typeof windowedBody;
  readonly measureWindowScrollMargin: typeof measureWindowScrollMargin;
  readonly readColumnViewport: typeof readColumnViewport;
  readonly columnWindowPlan: typeof columnWindowPlan;
  readonly cardLineMark: typeof cardLineMark;
}

const WINDOW_MATH_SLOT = Symbol.for("@adapttable/angular/windowMath");

function slotMath(): WindowMath | undefined {
  return (globalThis as Record<symbol, WindowMath | undefined>)[
    WINDOW_MATH_SLOT
  ];
}

/** Remember the code the window chunk just loaded. */
export function installWindowMath(math: WindowMath): void {
  (globalThis as Record<symbol, WindowMath>)[WINDOW_MATH_SLOT] = math;
}

/** The window's code, once its chunk has run. */
export function readWindowMath(): WindowMath | undefined {
  return slotMath();
}
