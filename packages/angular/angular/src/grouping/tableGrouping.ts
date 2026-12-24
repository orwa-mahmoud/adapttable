import {
  type AdaptTableFeature,
  type DataTable,
  FEATURE_IMPLEMENTATIONS,
  featureImplementation,
  featureOptionsOf,
  type MaybeSignal,
  type MaybeSignalOptional,
  readMaybe,
} from "@adapttable/angular";
import {
  type ExtraRow,
  type GroupAggregatesFn,
  type GroupByInput,
  type GroupedFlatEntry,
  type GroupingRuntimeSource,
  type TableSource,
} from "@adapttable/core";
import {
  devWarn,
  type GroupCollapseState,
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

import type { GroupingExtras } from "../features/groupingExtras";
import { sameFields } from "../layout/sameFields";

/**
 * The grouped table a kit renders: its keys, collapse state and flat
 * entries, and the actions that change them.
 *
 * @public
 */
export interface TableGrouping<TRow> {
  /** The grouping keys in order — one for a flat group, more for nested. */
  readonly groupBy: readonly string[];
  /** Which groups are closed. */
  readonly collapsed: GroupCollapseState;
  /** The per-group subtotals, with the reader's overrides applied. */
  readonly aggregates: GroupAggregatesFn<TRow> | undefined;
  /** Group headers, footers, "show more" rows, leaves and extras, in order. */
  readonly entries: readonly GroupedFlatEntry<TRow>[];
  /** Change the grouping keys. */
  readonly setGroupBy: (key: GroupByInput) => void;
  /** Open every group. */
  readonly expandAll: () => void;
  /** Close every group, at every level. */
  readonly collapseAll: () => void;
  /** Show the tree down to `depth`: `0` leaves only the outermost headers. */
  readonly collapseToDepth: (depth: number) => void;
  /** Reveal the next page of groups, or of one group's rows. */
  readonly showMore: (entry: {
    scope: "groups" | "rows";
    groupKey?: string;
  }) => void;
}

/**
 * Options for {@link injectGrouping}.
 *
 * @public
 */
export interface GroupingOptions<TRow> {
  /** The headless table: its columns and row identity. */
  readonly table: Pick<DataTable<TRow>, "allColumns" | "rowKey">;
  /** The live source, before grouping widens it. */
  readonly source: Signal<TableSource<TRow>>;
  /** The composed features; grouping arms on `grouping` or `groupingPanel`. */
  readonly features: readonly AdaptTableFeature[];
  /** Active locale, for a grouped column's `i18n` path. */
  readonly locale?: MaybeSignalOptional<string>;
  /** The injector to run in. */
  readonly injector?: Injector;
}

/** The grouping panel feature's own extras, for its declared aggregates. */
interface PanelFeature extends AdaptTableFeature {
  readonly extras?: { readonly groupAggregates?: unknown };
}

/**
 * The live grouped model while `grouping()` or `groupingPanel()` is composed,
 * `undefined` when neither is. The signal holds `undefined` while nothing
 * groups — no keys, or a source that cannot group.
 *
 * Render from `groupedViewSource(source)` while the signal holds a model: a
 * group spans pages, so the grouped table shows the full filtered set.
 *
 * @param options - See {@link GroupingOptions}.
 * @returns The model as a signal, or `undefined` when grouping is not composed.
 *
 * @public
 */
export function injectGrouping<TRow>(
  options: GroupingOptions<TRow>
): Signal<TableGrouping<TRow> | undefined> | undefined {
  return groupingOver(options);
}

/**
 * {@link injectGrouping} over features that may be declared again: which
 * groups are closed stays, and the model follows the options declared last.
 *
 * @param options - {@link GroupingOptions}, whose features may be a signal.
 * @returns The model as a signal, or `undefined` when grouping is not composed.
 */
export function groupingOver<TRow>(
  options: Omit<GroupingOptions<TRow>, "features"> & {
    readonly features: MaybeSignal<readonly AdaptTableFeature[]>;
  }
): Signal<TableGrouping<TRow> | undefined> | undefined {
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
  if (!options.injector) assertInInjectionContext(injectGrouping);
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
  const {
    collapsedGroupIds,
    defaultCollapsedGroupIds,
    onCollapsedGroupIdsChange,
  } = untracked(live);
  const collapse = code.collapse({
    collapsedGroupIds,
    defaultCollapsedGroupIds,
    onCollapsedGroupIdsChange:
      onCollapsedGroupIdsChange &&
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
  const projected = computed(() => {
    const collapsed = collapse();
    const pagingState = paging();
    const extras = live();
    return code.project({
      groupByKeys: groupByKeys(),
      source: groupingSource(),
      columns: table.allColumns(),
      locale: options.locale && readMaybe(options.locale),
      getRowId: (row) => table.rowKey(row),
      collapsedGroupIds: collapsed.collapsedGroupIds,
      groupAggregates: extras.groupAggregates,
      panelDeclared: panelDeclared(),
      groupFooters: extras.groupFooters,
      groupSort: extras.groupSort,
      groupFilter: extras.groupFilter,
      groupPageSize: extras.groupPageSize,
      groupRowPageSize: extras.groupRowPageSize,
      paging: pagingState.paging,
      extraRows: extras.extraRows,
    });
  });

  return computed((): TableGrouping<TRow> | undefined => {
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
  });
}
