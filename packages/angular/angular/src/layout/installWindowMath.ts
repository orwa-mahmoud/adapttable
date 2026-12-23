/**
 * Install what a windowed body runs, from the window chunk.
 *
 * The shell imports only the slot. This module is the one that names the
 * code, so a table that never windows does not download it.
 */
import {
  cardLineMark,
  columnWindowPlan,
  measureWindowScrollMargin,
  readColumnViewport,
  virtualizeIgnoredOnPage,
} from "@adapttable/core/binding";

import { windowedBody } from "./windowedBody";
import { installWindowMath } from "./windowMathSlot";

let angularWindowMathInstalled = false;

/**
 * Install row-window arithmetic once something on the table needs it.
 * Plain tables that never compose `virtualize()` do not call this.
 */
export function ensureAngularWindowMath(): void {
  if (angularWindowMathInstalled) return;
  installAngularWindowMath();
  angularWindowMathInstalled = true;
}

/** Fill the shell's slot with the real arithmetic. */
export function installAngularWindowMath(): void {
  installWindowMath({
    virtualizeIgnoredOnPage,
    windowedBody,
    measureWindowScrollMargin,
    readColumnViewport,
    columnWindowPlan,
    cardLineMark,
  });
}
