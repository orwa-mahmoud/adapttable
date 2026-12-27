/**
 * Virtualize feature factory for Angular.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  type VirtualizeImplementation,
} from "@adapttable/angular";
import {
  ensureWindowMath,
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
  injectTableVirtualizer,
} from "@adapttable/angular/window";
import { type VirtualizeInput } from "@adapttable/core/binding";
import { observeTablePrint } from "@adapttable/core/window";

import { withFeatureCode } from "../featureCode";
import { withFeatureNotices } from "./featureNotices";
import { coreVirtualize } from "./virtualizeFeature";

type VirtualizePrintImplementation = VirtualizeImplementation & {
  readonly observePrint?: typeof observeTablePrint;
};

function virtualizeImplementation(
  runtime: VirtualizeRuntime
): VirtualizePrintImplementation {
  return {
    ensureMath: runtime.ensureWindowMath,
    flat: runtime.injectTableVirtualizer,
    keyed: runtime.injectKeyedVirtualization,
    lines: runtime.injectKeyedVirtualizer,
    observePrint: observeTablePrint,
  };
}

interface VirtualizeRuntime {
  readonly ensureWindowMath: typeof ensureWindowMath;
  readonly injectTableVirtualizer: typeof injectTableVirtualizer;
  readonly injectKeyedVirtualization: typeof injectKeyedVirtualization;
  readonly injectKeyedVirtualizer: typeof injectKeyedVirtualizer;
}

function neverVirtualize(): never {
  throw new Error("virtualize is off for this table");
}

/** Filed when `virtualize(false)` — injectors are not wired. */
const DISABLED_VIRTUALIZE_IMPLEMENTATION: VirtualizePrintImplementation = {
  flat: neverVirtualize,
  keyed: neverVirtualize,
  lines: neverVirtualize,
};

const ENABLED_VIRTUALIZE_RUNTIME: VirtualizeRuntime = {
  ensureWindowMath,
  injectTableVirtualizer,
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
};

function isVirtualizeDisabled(options: VirtualizeInput): boolean {
  return options === false;
}

/**
 * Options the factory accepts — a boolean or the windowing knobs.
 *
 * @public
 */
export type VirtualizeOptions = VirtualizeInput;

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
  const feature = coreVirtualize(options);
  if (isVirtualizeDisabled(options)) {
    return withFeatureCode(
      feature,
      FEATURE_IMPLEMENTATIONS.virtualize,
      DISABLED_VIRTUALIZE_IMPLEMENTATION
    );
  }
  return withFeatureCode(
    withFeatureNotices(feature),
    FEATURE_IMPLEMENTATIONS.virtualize,
    virtualizeImplementation(ENABLED_VIRTUALIZE_RUNTIME)
  );
}
