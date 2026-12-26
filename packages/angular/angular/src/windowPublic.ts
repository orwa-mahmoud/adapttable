/**
 * The row window's injectors: `@adapttable/angular/window`.
 *
 * An entry of its own because a bundler places whole files. The main entry
 * re-exports these names, and a table that windows nothing does not load the
 * virtualizer behind them.
 *
 * @packageDocumentation
 */
import { ensureAngularWindowMath } from "./layout/installWindowMath";
import { installColumnWindow } from "./layout/windowMathSlot";
import { tableColumnWindow } from "./virtual/tableColumnWindow";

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

/**
 * Install row-window arithmetic once something on the table needs it.
 * Plain tables that never compose `virtualize()` do not call this.
 */
export function ensureWindowMath(): void {
  ensureAngularWindowMath();
  installColumnWindow(tableColumnWindow);
}
