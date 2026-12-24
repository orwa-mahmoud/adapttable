import type {
  AdaptTableFeature,
  ColumnDef,
  DataTable,
} from "@adapttable/angular";
import type { TableSource } from "@adapttable/core";
import type { GroupingPanelSlotProps } from "@adapttable/core/binding";
import type { Injector, Signal } from "@angular/core";

import { type RuntimeGrouping, tableRuntimeFor } from "../layout/tableRuntime";
import { groupingPanelOver } from "./groupingPanelModel";

/**
 * Options for {@link injectGroupingPanelState}.
 *
 * @public
 */
export interface GroupingPanelStateOptions<TRow> {
  /** The headless table. */
  readonly table: DataTable<TRow>;
  /** The live source the controller reads grouping from. */
  readonly source: Signal<TableSource<TRow>>;
  /** The composed features; the panel seeds from the one with id `grouping-panel`. */
  readonly features: readonly AdaptTableFeature[];
  /** The grouped entries, when the table groups its rows. */
  readonly grouping?: Signal<RuntimeGrouping<TRow> | undefined>;
  /** The injector to run effects in. */
  readonly injector?: Injector;
}

/**
 * The grouping strip's live state when the panel feature is composed.
 * Absent otherwise — the slot draws nothing.
 *
 * @param options - See {@link GroupingPanelStateOptions}.
 * @returns The state as a signal, or `undefined` when the feature is off.
 *
 * @public
 */
export function injectGroupingPanelState<TRow>(
  options: GroupingPanelStateOptions<TRow>
): Signal<GroupingPanelSlotProps<ColumnDef<TRow>>> | undefined {
  const { table, source, features, grouping } = options;
  return groupingPanelOver({
    ...options,
    runtime: () => tableRuntimeFor(table, source, features, grouping),
  });
}
