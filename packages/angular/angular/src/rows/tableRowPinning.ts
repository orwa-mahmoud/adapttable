import { type AdaptTableFeature, rowPinningModel } from "@adapttable/angular";
import type { TableLabels, UrlStateAdapter } from "@adapttable/core";
import type { RowPinningState } from "@adapttable/core/binding";
import type { Injector, Signal } from "@angular/core";

/**
 * Options for {@link injectTableRowPinning}.
 *
 * @public
 */
export interface TableRowPinningOptions<TRow> {
  /** The composed features; pinning arms on `rowPinning`. */
  readonly features: readonly AdaptTableFeature[];
  /** Row identity. */
  readonly getRowId: (row: TRow) => string;
  /** The table's resolved labels, for the pin actions' names. */
  readonly labels: Signal<Required<TableLabels>>;
  /** Whether grouping or a tree is armed, which refuses pinning. */
  readonly blocked: Signal<boolean>;
  /** The table's URL backend. */
  readonly urlAdapter?: UrlStateAdapter;
  /** Whether the table syncs with the URL. */
  readonly urlSync?: boolean;
  /** The table's URL namespace. */
  readonly urlKey?: string;
  /** The injector to run in. */
  readonly injector?: Injector;
}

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
  return rowPinningModel(options, injectTableRowPinning);
}
