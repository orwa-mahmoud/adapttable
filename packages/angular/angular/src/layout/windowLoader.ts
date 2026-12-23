/**
 * The row window the shell requests for a table that windows by itself.
 *
 * A module of its own, reached only through a dynamic import, so the
 * virtualizer is a separate chunk of the package. It names the virtualizer
 * by path: `@adapttable/angular` holds a copy too, and reaching that one
 * would put it in every table's first load.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  withFeatureImplementation,
} from "@adapttable/angular";
import { type VirtualizeInput } from "@adapttable/core/binding";
import { observeTablePrint } from "@adapttable/core/window";

import { coreVirtualize } from "../features/virtualizeFeature";
import type { VirtualizePrintImplementation } from "../features/virtualizePrint";
import {
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
  injectTableVirtualizer,
} from "../virtual/tableVirtualization";
import { ensureAngularWindowMath } from "./installWindowMath";

const VIRTUALIZE_IMPLEMENTATION: VirtualizePrintImplementation = {
  ensureMath: ensureAngularWindowMath,
  flat: injectTableVirtualizer,
  keyed: injectKeyedVirtualization,
  lines: injectKeyedVirtualizer,
  observePrint: observeTablePrint,
};

/**
 * Render only the rows in view.
 *
 * @param options - Master switch or the windowing knobs.
 * @returns The feature.
 */
export function virtualize(options: VirtualizeInput = true): AdaptTableFeature {
  return withFeatureImplementation(
    coreVirtualize(options),
    FEATURE_IMPLEMENTATIONS.virtualize,
    VIRTUALIZE_IMPLEMENTATION
  );
}
