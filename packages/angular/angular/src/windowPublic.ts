/**
 * The row window's injectors: `@adapttable/angular/window`.
 *
 * An entry of its own because a bundler places whole files. The main entry
 * re-exports these names, and a table that windows nothing does not load the
 * virtualizer behind them.
 *
 * @packageDocumentation
 */
export { ensureAngularWindowMath as ensureWindowMath } from "./layout/installWindowMath";
export {
  injectRowPairMeasurer,
  type ResizableVirtualizer,
  type RowPairMeasurer,
  type RowPairMeasurerOptions,
} from "./virtual/measureRowPair";
export {
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
  injectTableVirtualization,
  injectTableVirtualizer,
  type KeyedVirtualizationOptions,
  type TableVirtualizationOptions,
} from "./virtual/tableVirtualization";
