/**
 * The interactive grouping panel state for Angular: a core controller over
 * the live table, published as a signal the grouping strip and the
 * `GROUPING_PANEL` slot draw from. `groupingPanel()` carries this function, so
 * a table without the strip never loads it.
 */
import type {
  GroupedFlatEntry,
  TableRuntime,
  TableSource,
} from "@adapttable/core";
import { type GroupingPanelSlotProps } from "@adapttable/core/binding";
import { declaredAggregates, parseGroupBy } from "@adapttable/core/grouping";
import {
  computed,
  effect,
  inject,
  Injector,
  type Signal,
  untracked,
} from "@angular/core";

import type { ColumnDef } from "../columnDef";
import type { DataTable } from "../dataTable";
import { type AdaptTableFeature, featureImplementation } from "../featureHost";
import { FEATURE_IMPLEMENTATIONS } from "../featureImplementations";
import type { GroupingExtras } from "../features/groupingExtras";
import { fromStore } from "../store";

/**
 * A grouping-panel feature that also carries the seed keys and extras the
 * controller reads once.
 */
interface GroupingPanelFeature<TRow = unknown> extends AdaptTableFeature {
  readonly initialGroupBy?: string | readonly string[];
  readonly extras?: GroupingExtras<TRow>;
}

/**
 * Whether any composed feature is the grouping panel.
 */
function groupingPanelFeatureOf(
  features: readonly AdaptTableFeature[]
): GroupingPanelFeature | undefined {
  return features.find(
    (feature): feature is GroupingPanelFeature =>
      feature.id === "grouping-panel"
  );
}

/**
 * Runs a grouping panel implementation over a table. The `groupingPanel`
 * feature files it.
 *
 * @param options - The composed features, the table and source the strip
 *   reads, the runtime its controller drives, and the injector for effects.
 * @returns The state as a signal, or `undefined` when the feature is off.
 *
 * @public
 */
export function groupingPanelModel<TRow>(options: {
  readonly table: DataTable<TRow>;
  readonly source: Signal<TableSource<TRow>>;
  readonly features: readonly AdaptTableFeature[];
  readonly grouping?: Signal<
    { readonly entries: readonly GroupedFlatEntry<TRow>[] } | undefined
  >;
  readonly runtime: () => TableRuntime<TRow>;
  readonly injector?: Injector;
}): Signal<GroupingPanelSlotProps<ColumnDef<TRow>>> | undefined {
  const feature = groupingPanelFeatureOf(options.features);
  const code = featureImplementation(
    options.features,
    FEATURE_IMPLEMENTATIONS.groupingPanel
  );
  if (!feature || !code) return undefined;

  const injector = options.injector ?? inject(Injector);
  const runtime = options.runtime();
  const extras = feature.extras ?? {};
  const controller = code.controller({
    runtime,
    groupAggregates: extras.groupAggregates,
  });

  const snapshot = fromStore(
    {
      subscribe: controller.subscribe,
      getSnapshot: controller.getSnapshot,
    },
    { injector }
  );

  // Once, after the table is up: the controller seeds the keys only when
  // nothing (the URL, a saved view) already carries some.
  effect(
    () => {
      untracked(() => {
        controller.initialize(feature.initialGroupBy);
      });
    },
    { injector }
  );

  // A link, a saved view or a configuration change can carry an operation a
  // column no longer allows; reconcile whenever what that depends on changes.
  const reconcileKey = computed(() => controller.reconcileKey());
  effect(
    () => {
      reconcileKey();
      untracked(() => {
        controller.reconcile();
      });
    },
    { injector }
  );

  const declared = declaredAggregates(extras.groupAggregates);

  return computed((): GroupingPanelSlotProps<ColumnDef<TRow>> => {
    const current = options.source();
    const interactions = controller.interactions(snapshot(), declared);
    const state = code.state({
      interactions,
      groupBy: parseGroupBy(current.groupBy),
      columns: options.table.allColumns(),
      source: {
        groupAggregateOverrides: current.groupAggregateOverrides,
        setGroupAggregateOverrides: current.setGroupAggregateOverrides,
        allFilteredRows: current.allFilteredRows,
        groups: current.groups,
        capabilities: current.capabilities,
        honorsAggregates: current.honorsAggregates,
        queryAggregates: current.queryAggregates,
        aggregateOperations: current.aggregateOperations,
      },
    });
    if (!state) {
      throw new Error("grouping panel composed without interactions");
    }
    const grouped = options.grouping;
    return {
      state:
        grouped === undefined
          ? state
          : {
              ...state,
              aggregations: code.aggregations({
                source: current,
                columns: options.table.allColumns(),
                declared,
                entries: grouped()?.entries,
              }),
            },
      columns: options.table.allColumns(),
      labels: options.table.labels(),
      mobile: options.table.isMobile(),
      dir: options.table.dir(),
    };
  });
}
