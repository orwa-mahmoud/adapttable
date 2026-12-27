import {
  type AdaptTableFeature,
  type DataTable,
  rowReorderModel,
} from "@adapttable/angular";
import type { TableSource } from "@adapttable/core";
import type { RowReorderState as NeutralRowReorderState } from "@adapttable/core/binding";
import { computed, type Injector, type Signal } from "@angular/core";

import {
  type RuntimeGrouping,
  type RuntimeTableOptions,
  tableRuntimeFor,
} from "../layout/tableRuntime";

/**
 * Headless reorder state — core's contract with Angular's drag and key events.
 *
 * @public
 */
export type RowReorderState<TRow> = NeutralRowReorderState<
  TRow,
  DragEvent,
  KeyboardEvent
>;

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
  /** The tree, when the table's rows are one: a row then moves among its siblings. */
  readonly tree?: Signal<RuntimeTableOptions<TRow>["tree"]>;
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
  const { table, source, features, grouping, tree, injector } = options;
  return rowReorderModel(
    {
      features,
      runtime: () =>
        tableRuntimeFor(
          table,
          source,
          features,
          grouping,
          computed(() => ({ tree: tree?.() }))
        ),
      injector,
    },
    injectRowReorder
  );
}
