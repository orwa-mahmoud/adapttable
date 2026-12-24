import type { RowPinningState } from "@adapttable/core/binding";
import type { Signal } from "@angular/core";

import { rowPinningOver, type TableRowPinningOptions } from "./rowPinningModel";

export type { TableRowPinningOptions } from "./rowPinningModel";

/**
 * The live pin state while `rowPinning()` is composed, `undefined` when it
 * is not. The signal holds `undefined` while grouping or a tree refuses it,
 * with a development warning.
 *
 * @param options - See {@link TableRowPinningOptions}.
 * @returns The state as a signal, or `undefined` when pinning is not composed.
 *
 * @public
 */
export function injectTableRowPinning<TRow>(
  options: TableRowPinningOptions<TRow>
): Signal<RowPinningState<TRow> | undefined> | undefined {
  return rowPinningOver(options, injectTableRowPinning);
}
