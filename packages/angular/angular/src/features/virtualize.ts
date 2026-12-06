/**
 * Virtualize feature factory for Angular.
 */
import {
  observeTablePrint,
  type VirtualizeInput,
} from "@adapttable/core/binding";

import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  type VirtualizeImplementation,
  withFeatureImplementation,
} from "@adapttable/angular";
import {
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
  injectTableVirtualizer,
} from "../virtual/tableVirtualization";
import { coreVirtualize } from "./virtualizeFeature";

type VirtualizePrintImplementation = VirtualizeImplementation & {
  readonly observePrint?: typeof observeTablePrint;
};

/**
 * Options the factory accepts — a boolean or the windowing knobs.
 *
 * @public
 */
export type VirtualizeOptions = VirtualizeInput;

/** The windowing code, filed by {@link virtualize}. */
const VIRTUALIZE_IMPLEMENTATION: VirtualizePrintImplementation = {
  flat: injectTableVirtualizer,
  keyed: injectKeyedVirtualization,
  lines: injectKeyedVirtualizer,
  observePrint: observeTablePrint,
};

/**
 * Render only the rows in view.
 *
 * ```ts
 * import { virtualize } from "@adapttable/angular-unstyled/virtualize";
 *
 * features: [virtualize(), virtualize({ estimateRowSize: 56 })]
 * ```
 *
 * @param options - Master switch or the windowing knobs.
 * @returns The feature.
 *
 * @public
 */
export function virtualize(
  options: VirtualizeOptions = true
): AdaptTableFeature {
  return withFeatureImplementation(
    coreVirtualize(options),
    FEATURE_IMPLEMENTATIONS.virtualize,
    VIRTUALIZE_IMPLEMENTATION
  );
}
