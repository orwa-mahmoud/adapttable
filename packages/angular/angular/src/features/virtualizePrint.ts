import type { observeTablePrint } from "@adapttable/core/binding";

import type { VirtualizeImplementation } from "../featureImplementations";

/**
 * The row window, plus the print listener the table shell subscribes to.
 *
 * The root entry owns {@link VirtualizeImplementation}. This companion stays
 * unexported so the features and adapter entries can share it.
 */
export interface VirtualizePrintImplementation extends VirtualizeImplementation {
  readonly observePrint?: typeof observeTablePrint;
}
