import type { AdaptTableFeature, DataTable } from "@adapttable/angular";
import type { TableSource } from "@adapttable/core";
import type { Injector, Signal } from "@angular/core";

import { type RuntimeGrouping, tableRuntimeFor } from "../layout/tableRuntime";
import { rowReorderOver, type RowReorderState } from "./rowReorderModel";

export type { RowReorderState } from "./rowReorderModel";

/**
 * Options for {@link injectRowReorder}.
 *
 * @public
 */
export interface RowReorderStateOptions<TRow> {
  /** The headless table. */
  readonly table: DataTable<TRow>;
  /** The live source the controller reads rows from. */
  readonly source: Signal<TableSource<TRow>>;
  /** The composed features; the reorder seeds from the one with id `row-reorder`. */
  readonly features: readonly AdaptTableFeature[];
  /** The grouped entries, when the table groups its rows. */
  readonly grouping?: Signal<RuntimeGrouping<TRow> | undefined>;
  /** The injector to run effects in. */
  readonly injector?: Injector;
}

/**
 * The live reorder state when `rowReorder` is composed. Absent
 * otherwise — the grip draws nothing.
 *
 * @param options - See {@link RowReorderStateOptions}.
 * @returns The state as a signal, or `undefined` when the feature is off.
 *
 * @public
 */
export function injectRowReorder<TRow>(
  options: RowReorderStateOptions<TRow>
): Signal<RowReorderState<TRow>> | undefined {
  const { table, source, features, grouping, injector } = options;
  return rowReorderOver(
    {
      features,
      runtime: () => tableRuntimeFor(table, source, features, grouping),
      injector,
    },
    injectRowReorder
  );
}
