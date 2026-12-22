/**
 * The table data controller: which tier serves a table's rows, and the
 * declarative filters every tier shares.
 *
 * A binding holds one {@link TableData} per table and creates the frontend
 * and server facades once for that mount. Each update it hands over the
 * table's data props and gets a {@link TableDataPlan} back — the tier, the
 * merged filter runtime, the predicate the frontend tier filters with and the
 * facet keys the server tier asks for — builds the tier's source from it, then
 * hands that source back to have facet counts computed where no server
 * answered them. The controller also loads each filter's own option list once,
 * and, when a frontend table has an `onQueryChange`, tells it about each
 * change. A binding adds only its own reactivity and the moment it commits.
 *
 * Selection and lifetime are different. `plan` names the active tier. The
 * other built-in facade stays constructed and retained: a switch does not
 * dispose it, and an external `source` is never disposed here. The host owns
 * that object.
 *
 * | State | What it is | Commit boundary |
 * | --- | --- | --- |
 * | active | The tier `plan` returns. `finish` reads this source. | `commit` notifies only when `mode` is `"frontend"`. |
 * | inactive | The other built-in facade. It is given {@link INACTIVE_TIER_ROWS} and no query callback, so it does not search. | Readers do not see it. |
 * | retained | That facade's view, URL and request state. | A tier switch does not abort a notice already sent. |
 * | disposed | `dispose` has run. The notice in flight is aborted. | The external source is left alone. |
 */

import type { ColumnMetadata, ExtraFilters } from "../contracts/columns";
import type {
  FacetMap,
  QueryFilterGroup,
  TableQuery,
} from "../contracts/query";
import type { FeatureHostState } from "../features/currentHost";
import type { FilterDef, FilterRuntime } from "../filters/filterDefs";
import type { FilterEngine } from "../filters/filterEngine";
import type {
  FilterTypeRegistry,
  FilterTypeSpec,
} from "../filters/filterRegistry";
import {
  boundFilter,
  joinFilters,
  type RowFilter,
  type RowTest,
} from "../rows/rowTest";
import { stableKey } from "../utils/stableKey";
import {
  createFilterOptionsLoader,
  createQueryEmitter,
  type DataTier,
  type LoadedFilterOption,
  type QueryEmitter,
  resolveDataTier,
  type TableQueryListener,
  warnDataTierMisuse,
} from "./dataTier";

/**
 * Rows, or columns, an inactive built-in tier receives.
 *
 * One array for every table. A repeat update of an inactive tier is the same
 * dataset, so the facade does not search again. Do not mutate it.
 *
 * @public
 */
export const INACTIVE_TIER_ROWS: readonly never[] = [];

/**
 * The value a tier receives while it is, or is not, the one serving.
 *
 * @public
 */
export function activeTierValue<T>(active: boolean, value: T, idle: T): T {
  return active ? value : idle;
}

/**
 * Rows a built-in tier is given.
 *
 * Inactive, or active with no host array, this is {@link INACTIVE_TIER_ROWS}.
 * The host's own array is returned as given.
 *
 * @public
 */
export function tierRows<TRow>(
  active: boolean,
  data: readonly TRow[] | undefined
): readonly TRow[] {
  if (!active || data === undefined) return INACTIVE_TIER_ROWS;
  return data;
}
import { createSourceSignal, memoOne } from "./sourceState";
import type { TableSource } from "./TableSource";

const EMPTY_REGISTRY: FilterTypeRegistry = {
  get: () => undefined,
  has: () => false,
  types: () => [],
};

const EMPTY_RUNTIME: FilterRuntime<never> = {
  defs: [],
  arrayExtraKeys: [],
  numberExtraKeys: [],
  filterLabels: {},
  filterFn: () => true,
  registry: EMPTY_REGISTRY,
};

/**
 * A table's data props, as of one update.
 *
 * @public
 */
export interface TableDataConfig<TRow> {
  /**
   * The filter engine, when the filters feature is composed. Without it no
   * filter is built, counted or loaded.
   */
  readonly engine: FilterEngine | undefined;
  /** Full-control tier: a prebuilt source. */
  readonly source?: TableSource<TRow>;
  /** Frontend tier: every row; the table filters, sorts and pages them. */
  readonly data?: readonly TRow[];
  /**
   * A frontend table's change notification: told of each committed change
   * to page, page size, search, sort and filters, never of the mount.
   */
  readonly onViewChange?: TableQueryListener;
  /** Columns — their `filter` shorthands feed the runtime. */
  readonly columns: readonly ColumnMetadata<TRow>[];
  /** Table-level declarative filters. */
  readonly declaredFilters?: readonly FilterDef<TRow>[];
  /** Extra or replacement filter types merged onto the built-in registry. */
  readonly filterTypes?: readonly FilterTypeSpec[];
  /** The host of this table — filter-type plugins resolve from here. */
  readonly featureHost?: FeatureHostState;
  /** Active locale for `i18n` column paths. */
  readonly locale?: string;
  /** Extra client-side predicate AND-ed with the declarative ones. */
  readonly filterFn?: (row: TRow, extra: ExtraFilters) => boolean;
}

/**
 * What the table runs on, as of one update.
 *
 * @public
 */
export interface TableDataPlan<TRow> {
  /** Which tier serves the rows. */
  readonly tier: DataTier;
  /** The merged declarative-filter runtime. */
  readonly runtime: FilterRuntime<TRow>;
  /** Stable key for declared filter semantics, independent of rows and generated callbacks. */
  readonly filterKey: string;
  /**
   * The declarative filters AND-ed with the host's `filterFn`; absent when
   * the table has neither, so nothing filters row by row.
   */
  readonly filterFn: ((row: TRow, extra: ExtraFilters) => boolean) | undefined;
  /** Evaluates the AND/OR filter tree, when the engine is composed. */
  readonly filterTreeFn:
    ((row: TRow, tree: QueryFilterGroup) => boolean) | undefined;
}

/**
 * One table's data controller.
 *
 * @public
 */
export interface TableData<TRow> {
  /** Plan this update. The same inputs give the same pieces. */
  readonly plan: (config: TableDataConfig<TRow>) => TableDataPlan<TRow>;
  /**
   * The source the table reads: `resolved` with facet counts computed from
   * its searched rows when nothing answered them. `frontend` is the frontend
   * tier's source, which a frontend table's `onViewChange` is told about.
   */
  readonly finish: (sources: {
    readonly resolved: TableSource<TRow>;
    readonly frontend: TableSource<TRow>;
  }) => TableSource<TRow>;
  /**
   * Once the frame is on screen: tell a frontend table's `onViewChange`
   * about a change. The mount is not a change. A source tier
   * records the key and does not notify, and it does not abort a notice a
   * previous frontend commit already sent. `dispose` is what aborts that.
   */
  readonly commit: () => void;
  /**
   * Abort the notification in flight, for when the table goes away.
   * An external `source` is host-owned and is not disposed.
   */
  readonly dispose: () => void;
  /**
   * Start every option list the current filters load on their own, once each.
   * Returns the release: a load that settles after it reports nothing.
   */
  readonly loadOptions: () => () => void;
  /** Be told when a loaded option list moved the plan. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Moves each time subscribers are told, for a snapshot-based binding. */
  readonly revision: () => number;
}

/** The change notice a frontend table's `onViewChange` receives. */
function noticeOf<TRow>(source: TableSource<TRow>): TableQuery {
  return {
    page: source.page,
    limit: source.limit,
    search: source.search,
    sortBy: source.sortBy,
    sortDir: source.sortDir,
    sortLevels: source.sortLevels ?? [],
    filters: source.extra,
  };
}

/**
 * The filter tree as a row filter. An engine that can prepare a tree reads it
 * once for a pass over the rows.
 */
export function treeFilter<TRow>(
  engine: FilterEngine,
  { defs, registry }: Pick<FilterRuntime<TRow>, "defs" | "registry">
): RowFilter<TRow, QueryFilterGroup> {
  const filter: RowFilter<TRow, QueryFilterGroup> = (row, tree) =>
    engine.evaluateTree(tree, row, defs, registry);
  const rule: { readonly evaluateTree: TreeRule } = engine;
  const { prepare } = rule.evaluateTree;
  if (prepare) filter.prepare = (tree) => prepare(tree, defs, registry);
  return filter;
}

/** An engine's tree rule, which may carry how to prepare a tree. */
type TreeRule = FilterEngine["evaluateTree"] & {
  prepare?: <TRow>(
    tree: QueryFilterGroup,
    defs: readonly FilterDef<TRow>[],
    registry: FilterTypeRegistry
  ) => RowTest<TRow>;
};

/**
 * Create one table's data controller.
 *
 * @public
 */
export function createTableData<TRow>(): TableData<TRow> {
  const signal = createSourceSignal();
  const { notify } = signal;
  // Plain tables never allocate filter identity bookkeeping. The optional
  // engine owns authored semantics; this controller only tracks replacement.
  let engines: WeakMap<FilterEngine, number> | undefined;
  let nextEngine = 0;
  const engineKey = (engine: FilterEngine | undefined): number => {
    if (!engine) return 0;
    engines ??= new WeakMap();
    const existing = engines.get(engine);
    if (existing !== undefined) return existing;
    const next = ++nextEngine;
    engines.set(engine, next);
    return next;
  };

  const loader = createFilterOptionsLoader();
  const optionCache = new Map<
    string,
    () => Promise<readonly { value: string; label: string }[]>
  >();
  let loadedOptions: Record<string, readonly LoadedFilterOption[]> = {};
  let latest:
    { config: TableDataConfig<TRow>; plan: TableDataPlan<TRow> } | undefined;
  let abortNotice: (() => void) | undefined;
  let emitter: QueryEmitter | undefined;
  let notice: { query: TableQuery; key: string } | undefined;

  const extensionsOf = memoOne(
    (
      filterTypes: TableDataConfig<TRow>["filterTypes"],
      featureHost: TableDataConfig<TRow>["featureHost"]
    ) => ({ filterTypes, featureHost })
  );
  const runtimeOf = memoOne(
    (
      engine: FilterEngine | undefined,
      columns: readonly ColumnMetadata<TRow>[],
      declaredFilters: readonly FilterDef<TRow>[] | undefined,
      locale: string | undefined,
      data: readonly TRow[] | undefined,
      loaded: Record<string, readonly LoadedFilterOption[]>,
      extensions: ReturnType<typeof extensionsOf>
    ): FilterRuntime<TRow> =>
      engine
        ? engine.buildRuntime({
            columns,
            declaredFilters,
            locale,
            data: data ?? [],
            loadedOptions: loaded,
            ...extensions,
            optionCache,
          })
        : (EMPTY_RUNTIME as FilterRuntime<TRow>)
  );
  // No filters feature and no host predicate: no predicate at all, so the
  // source skips the filter pass instead of calling `() => true` per row.
  const combinedFilterOf = memoOne(
    (
      runtime: FilterRuntime<TRow>,
      filterFn: ((row: TRow, extra: ExtraFilters) => boolean) | undefined
    ) => {
      if (runtime === EMPTY_RUNTIME) return filterFn;
      return filterFn
        ? joinFilters(() => [runtime.filterFn, filterFn])
        : runtime.filterFn;
    }
  );
  const treeFilterOf = memoOne(
    (engine: FilterEngine | undefined, runtime: FilterRuntime<TRow>) =>
      engine && treeFilter(engine, runtime)
  );
  // Facet counts for the checklist filters, when nothing else answered them:
  // a frontend tier has the rows in hand, so the counts come from the same
  // predicate the table filters with — every filter EXCEPT the one being
  // counted, which is what makes a checklist show what each choice yields.
  // Named by what the counts read, so a page turn or a sort keeps them.
  const facetsOf = memoOne(
    (
      engine: FilterEngine | undefined,
      answered: FacetMap | undefined,
      rows: readonly TRow[] | undefined,
      extra: ExtraFilters,
      tree: QueryFilterGroup | undefined,
      { defs, registry }: FilterRuntime<TRow>,
      filterFn: TableDataPlan<TRow>["filterFn"],
      filterTreeFn: TableDataPlan<TRow>["filterTreeFn"]
    ): FacetMap | undefined => {
      if (!engine || answered) return answered;
      if (!rows) return undefined;
      const keep = joinFilters<TRow, ExtraFilters>(() => [
        filterFn,
        boundFilter(filterTreeFn, tree),
      ]);
      return engine.computeFacets(defs, rows, extra, keep, registry);
    }
  );
  const withFacets = memoOne(
    (resolved: TableSource<TRow>, facets: FacetMap | undefined) =>
      facets ? { ...resolved, facets } : resolved
  );

  function plan(config: TableDataConfig<TRow>): TableDataPlan<TRow> {
    const { engine, source, data } = config;
    const runtime = runtimeOf(
      engine,
      config.columns,
      config.declaredFilters,
      config.locale,
      data,
      loadedOptions,
      extensionsOf(config.filterTypes, config.featureHost)
    );
    const tier = resolveDataTier(source);
    warnDataTierMisuse(source, data);
    const next: TableDataPlan<TRow> = {
      tier,
      runtime,
      filterKey: stableKey([
        engineKey(engine),
        config.filterFn !== undefined,
        runtime.filterKey,
      ]),
      filterFn: combinedFilterOf(runtime, config.filterFn),
      filterTreeFn: treeFilterOf(engine, runtime),
    };
    latest = { config, plan: next };
    return next;
  }

  return {
    plan,
    finish({ resolved, frontend }) {
      if (!latest) return resolved;
      const { config, plan: planned } = latest;
      // The key the table mounted with is already seen: a notification is a
      // CHANGE, and the mount is not one.
      const query = noticeOf(frontend);
      const key = stableKey(query);
      emitter ??= createQueryEmitter(key);
      notice = { query, key };
      const facets = facetsOf(
        config.engine,
        resolved.facets,
        resolved.allSearchedRows,
        resolved.extra,
        resolved.filterTree,
        planned.runtime,
        planned.filterFn,
        planned.filterTreeFn
      );
      return withFacets(resolved, facets);
    },
    commit() {
      if (!emitter || !notice || !latest) return;
      const { config, plan: planned } = latest;
      const abort = emitter.emitIfChanged(
        planned.tier === "frontend" ? config.onViewChange : undefined,
        notice.query,
        notice.key
      );
      if (abort) {
        abortNotice?.();
        abortNotice = abort;
      }
    },
    dispose() {
      abortNotice?.();
      abortNotice = undefined;
    },
    loadOptions() {
      if (!latest?.config.engine) return () => undefined;
      const { plan: planned } = latest;
      return loader.load(planned.runtime.defs, (key, options) => {
        loadedOptions = { ...loadedOptions, [key]: options };
        notify();
      });
    },
    subscribe: signal.subscribe,
    revision: signal.revision,
  };
}
