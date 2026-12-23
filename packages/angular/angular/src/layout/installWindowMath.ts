/**
 * Install the row-window arithmetic from the window chunk.
 *
 * The shell imports only the slot. This module is the one that names the
 * arithmetic, so a table that never windows does not download it.
 */
import { windowGroupedEntries } from "@adapttable/core";
import {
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
    estimateBodyItemSize,
    bodyWindowKind,
    resolveBodyVirtualization,
    windowGroupedEntries,
    withSourceIndices,
    measureWindowScrollMargin,
    readColumnViewport,
    columnWindowPlan,
    observeCardGrid,
    sameCardGrid,
    planCardLines,
    cardLineEstimate,
    cardLineOverscan,
    cardLineOf,
    cardLineWindow,
    cardRowWindow,
    cardLineMeasure,
    cardLineMark,
    lastCardLineItem,
  });
}
