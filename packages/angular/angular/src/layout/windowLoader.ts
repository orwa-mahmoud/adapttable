/**
 * The row window the shell loads after the first paint.
 *
 * Not `@adapttable/angular/virtualize`. The root re-exports that entry, and
 * loading the same module on demand keeps the virtualizer in a plain table's
 * first load. This factory is the same behavior, and the package bundles it
 * into the shell's own chunk.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  type VirtualizeImplementation,
  withFeatureImplementation,
} from "@adapttable/angular";
import { observeTablePrint, type VirtualizeInput } from "@adapttable/core/binding";

import { coreVirtualize } from "../features/virtualizeFeature";
import {
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
  injectTableVirtualizer,
} from "../virtual/tableVirtualization";

/** The print listener the row window publishes beside its virtualizers. */
interface WindowedVirtualize extends VirtualizeImplementation {
  readonly observePrint?: typeof observeTablePrint;
}

const VIRTUALIZE_IMPLEMENTATION: WindowedVirtualize = {
  flat: injectTableVirtualizer,
  keyed: injectKeyedVirtualization,
  lines: injectKeyedVirtualizer,
  observePrint: observeTablePrint,
};

/**
 * Render only the rows in view. The shell calls this after the first paint.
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
