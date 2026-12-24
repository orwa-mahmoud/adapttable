/**
 * The grouped rows a table renders, built by the code the grouping features
 * bring. They carry this function, so an ungrouped table never loads it.
 */
import {
  type ExtraRow,
  type GroupByInput,
  type GroupingRuntimeSource,
  type TableSource,
} from "@adapttable/core";
import {
  devWarn,
  type GroupCollapseState,
  type GroupedTableView,
  sameItems,
} from "@adapttable/core/binding";
import { declaredAggregates, parseGroupBy } from "@adapttable/core/grouping";
import {
  assertInInjectionContext,
  computed,
  effect,
  inject,
  Injector,
  type Signal,
  untracked,
} from "@angular/core";

import type { DataTable } from "../dataTable";
import {
  type AdaptTableFeature,
  featureImplementation,
  featureOptionsOf,
} from "../featureHost";
import { FEATURE_IMPLEMENTATIONS } from "../featureImplementations";
import type { GroupingExtras } from "../features/groupingExtras";
import { sameFields } from "../layout/sameFields";
import {
  type MaybeSignal,
  type MaybeSignalOptional,
  readMaybe,
} from "../store";

/** The grouping panel feature's own extras, for its declared aggregates. */
interface PanelFeature extends AdaptTableFeature {
  readonly extras?: { readonly groupAggregates?: unknown };
}

/**
 * Runs a grouping implementation over a table. The features may be declared
 * again: which groups are closed stays, and the model follows the options
 * declared last. The grouping features file it.
 *
 * @param options - The table, its source and the composed features.
 * @param caller - The function an error outside an injection context names.
 * @returns The model as a signal, or `undefined` when grouping is not composed.
 *
 * @public
 */
export function groupingModel<TRow>(
  options: {
    readonly table: Pick<DataTable<TRow>, "allColumns" | "rowKey">;
    readonly source: Signal<TableSource<TRow>>;
    readonly features: MaybeSignal<readonly AdaptTableFeature[]>;
    readonly locale?: MaybeSignalOptional<string>;
    readonly injector?: Injector;
  },
  caller: (...inputs: never[]) => unknown = groupingModel
): Signal<GroupedTableView<TRow, GroupCollapseState> | undefined> | undefined {
  const { table } = options;
  const features = readMaybe(options.features);
  const panelOf = (
    list: readonly AdaptTableFeature[]
  ): PanelFeature | undefined =>
    list.find((feature) => feature.id === "grouping-panel");
  const armed =
    panelOf(features) !== undefined ||
    features.some((f) => f.id === "grouping");
  const code = featureImplementation(
    features,
    FEATURE_IMPLEMENTATIONS.grouping
  );
  if (!armed || !code) return undefined;
  if (!options.injector) assertInInjectionContext(caller);
  const injector = options.injector ?? inject(Injector);

  type Extras = GroupingExtras<TRow> & {
    readonly groupBy?: string | readonly string[];
    readonly extraRows?: readonly ExtraRow[];
  };
  const live = computed(
    () => featureOptionsOf(readMaybe(options.features)) as Extras
  );
  const panelDeclared = computed(() =>
    declaredAggregates(
      panelOf(readMaybe(options.features))?.extras?.groupAggregates
    )
  );
  const collapse = code.collapse({
    collapsedGroupIds: computed(() => live().collapsedGroupIds),
    defaultCollapsedGroupIds: untracked(live).defaultCollapsedGroupIds,
    onCollapsedGroupIdsChange:
      untracked(live).onCollapsedGroupIdsChange &&
      ((ids) => {
        untracked(live).onCollapsedGroupIdsChange?.(ids);
      }),
    injector,
  });
  const paging = code.paging({ injector });

  const groupByKeys = computed(
    () => parseGroupBy(live().groupBy ?? options.source().groupBy),
    { equal: sameItems }
  );
  // Only the fields grouping reads, so a page or a search does not rebuild
  // the grouped model.
  const groupingSource = computed(
    (): GroupingRuntimeSource<TRow> => code.sourceOf(options.source()),
    { equal: sameFields }
  );

  if (ngDevMode) {
    effect(
      () => {
        const warning = code.ignoredWarning(groupByKeys(), groupingSource());
        if (warning !== undefined) devWarn(warning);
      },
      { injector }
    );
  }

  const setGroupBy = (key: GroupByInput): void => {
    const keys = parseGroupBy(key);
    options.source().setGroupBy(keys);
    untracked(live).onGroupByChange?.(keys);
  };
  const groupAggregates = computed(() => live().groupAggregates);
  const groupTotals = computed(() => {
    const mapper = groupAggregates();
    return mapper && (code.totals?.(mapper, computed) ?? mapper);
  });
  const projected = computed(() => {
    const collapsed = collapse();
    const pagingState = paging();
    const extras = live();
    const functions = {
      groupAggregates: groupTotals(),
      groupSort: extras.groupSort,
      groupFilter: extras.groupFilter,
    };
    return code.project({
      groupByKeys: groupByKeys(),
      source: groupingSource(),
      columns: table.allColumns(),
      locale: options.locale && readMaybe(options.locale),
      getRowId: (row) => table.rowKey(row),
      collapsedGroupIds: collapsed.collapsedGroupIds,
      ...(code.anew?.(functions) ?? functions),
      panelDeclared: panelDeclared(),
      groupFooters: extras.groupFooters,
      groupPageSize: extras.groupPageSize,
      groupRowPageSize: extras.groupRowPageSize,
      paging: pagingState.paging,
      extraRows: extras.extraRows,
    });
  });

  return computed(
    (): GroupedTableView<TRow, GroupCollapseState> | undefined => {
      const collapsed = collapse();
      const pagingState = paging();
      const extras = live();
      return code.bundle({
        groupBy: groupByKeys(),
        projection: projected(),
        collapsed,
        setGroupBy,
        paging: pagingState,
        groupPageSize: extras.groupPageSize,
        groupRowPageSize: extras.groupRowPageSize,
        onGroupLoadMore: extras.onGroupLoadMore,
      });
    }
  );
}
