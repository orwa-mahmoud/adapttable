/**
 * Virtualize feature factory for Angular.
 */
import {
  observeTablePrint,
  VIRTUALIZE_LABELS,
  type VirtualizeInput,
} from "@adapttable/core/binding";

import {
  type AdaptTableFeature,
  withFeatureImplementation,
} from "../featureHost";
import { FEATURE_IMPLEMENTATIONS } from "../featureImplementations";
import {
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
  injectTableVirtualizer,
} from "../virtual/tableVirtualization";
import type { VirtualizePrintImplementation } from "./virtualizePrint";

/**
 * The same feature the shared binding's `coreVirtualize` returns, built here
 * so the chunk the shell already imports does not keep that factory. The
 * name stays, because a table that composes the feature is measured by it.
 */
function coreVirtualize(options: VirtualizeInput): AdaptTableFeature {
  const patch =
    typeof options === "boolean"
      ? { virtualize: options }
      : { virtualize: true, ...options };
  return { id: "virtualize", labels: VIRTUALIZE_LABELS, apply: () => patch };
}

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
