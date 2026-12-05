/**
 * Install the row-window arithmetic from the window chunk.
 *
 * The shell imports only the slot. This module is the one that names the
 * arithmetic, so a table that never windows does not download it.
 */
import { windowGroupedEntries } from "@adapttable/core";
import {
  bodyWindowKind,
  columnWindowPlan,
  estimateBodyItemSize,
  measureWindowScrollMargin,
  readColumnViewport,
  resolveBodyVirtualization,
  virtualizeIgnoredOnPage,
  withSourceIndices,
} from "@adapttable/core/binding";

import { installWindowMath } from "./windowMathSlot";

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
  });
}
