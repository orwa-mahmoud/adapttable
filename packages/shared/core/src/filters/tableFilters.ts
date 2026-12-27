/**
 * The filter half of one table's data controller: the runtime its declared
 * filters build, the predicates the frontend tier filters with, facet counts
 * nothing else answered, and each filter's own option list.
 *
 * It comes with the filter engine, so a table without filters loads none of
 * it. A table keeps the half its first engine made and hands it the engine of
 * each update: a list loaded once stays loaded when the features are written
 * anew on every render.
 */
import type { ColumnMetadata, ExtraFilters } from "../contracts/columns";
import type { FacetMap, QueryFilterGroup } from "../contracts/query";
import type { FeatureHostState } from "../features/currentHost";
import {
  boundFilter,
  joinFilters,
  type RowFilter,
  type RowTest,
} from "../rows/rowTest";
import {
  createFilterOptionsLoader,
  type LoadedFilterOption,
} from "../source/dataTier";
import { memoOne } from "../source/sourceState";
import type { TableSource } from "../source/TableSource";
import type { FilterDef, FilterRuntime } from "./filterDefs";
import type { FilterEngine } from "./filterEngine";
import type { FilterTypeRegistry, FilterTypeSpec } from "./filterRegistry";

/** A row predicate over the applied filter values. */
type ValuesFilter<TRow> = (row: TRow, extra: ExtraFilters) => boolean;

/**
 * One table's filters, as its data controller runs them.
 *
 * @public
 */
export interface TableFilters<TRow> {
  /** What this update filters by. The same inputs give the same pieces. */
  readonly plan: (
    engine: FilterEngine,
    config: {
      readonly columns: readonly ColumnMetadata<TRow>[];
      readonly data?: readonly TRow[];
      readonly declaredFilters?: readonly FilterDef<TRow>[];
      readonly filterTypes?: readonly FilterTypeSpec[];
      readonly featureHost?: FeatureHostState;
      readonly locale?: string;
      readonly filterFn?: (row: TRow, extra: ExtraFilters) => boolean;
    }
  ) => {
    /** Which engine this is, counted from 1 as the table meets them. */
    readonly engineKey: number;
    /** The merged declarative-filter runtime. */
    readonly runtime: FilterRuntime<TRow>;
    /** The declarative filters AND-ed with the host's `filterFn`. */
    readonly filterFn: (row: TRow, extra: ExtraFilters) => boolean;
    /** Evaluates the AND/OR filter tree. */
    readonly filterTreeFn: (row: TRow, tree: QueryFilterGroup) => boolean;
  };
  /** The source with facet counts computed from its searched rows. */
  readonly withFacets: (
    engine: FilterEngine,
    source: TableSource<TRow>,
    plan: {
      readonly runtime: FilterRuntime<TRow>;
      readonly filterFn?: (row: TRow, extra: ExtraFilters) => boolean;
      readonly filterTreeFn?: (row: TRow, tree: QueryFilterGroup) => boolean;
    }
  ) => TableSource<TRow>;
  /**
   * Start every option list the filters load on their own, once each. Returns
   * the release: a load that settles after it reports nothing.
   */
  readonly loadOptions: (defs: readonly FilterDef<TRow>[]) => () => void;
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
 * The filter tree as a row filter. An engine that can prepare a tree reads it
 * once for a pass over the rows.
 */
export function treeFilter<TRow>(
  engine: Pick<FilterEngine, "evaluateTree">,
  { defs, registry }: Pick<FilterRuntime<TRow>, "defs" | "registry">
): RowFilter<TRow, QueryFilterGroup> {
  const filter: RowFilter<TRow, QueryFilterGroup> = (row, tree) =>
    engine.evaluateTree(tree, row, defs, registry);
  const rule: { readonly evaluateTree: TreeRule } = engine;
  const { prepare } = rule.evaluateTree;
  if (prepare) filter.prepare = (tree) => prepare(tree, defs, registry);
  return filter;
}

/**
 * Create the filter half of one table's data controller.
 *
 * @param notify - Tells the table that a loaded option list moved its plan.
 * @returns The filter half.
 *
 * @public
 */
export function createTableFilters<TRow>(
  notify: () => void
): TableFilters<TRow> {
  const engines = new WeakMap<FilterEngine, number>();
  let nextEngine = 0;
  const engineKeyOf = (engine: FilterEngine): number => {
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

  const extensionsOf = memoOne(
    (
      filterTypes: readonly FilterTypeSpec[] | undefined,
      featureHost: FeatureHostState | undefined
    ) => ({ filterTypes, featureHost })
  );
  const runtimeOf = memoOne(
    (
      engine: FilterEngine,
      columns: readonly ColumnMetadata<TRow>[],
      declaredFilters: readonly FilterDef<TRow>[] | undefined,
      locale: string | undefined,
      data: readonly TRow[] | undefined,
      loaded: Record<string, readonly LoadedFilterOption[]>,
      extensions: ReturnType<typeof extensionsOf>
    ): FilterRuntime<TRow> =>
      engine.buildRuntime({
        columns,
        declaredFilters,
        locale,
        data: data ?? [],
        holdsRows: data !== undefined,
        loadedOptions: loaded,
        ...extensions,
        optionCache,
      })
  );
  const combinedFilterOf = memoOne(
    (runtime: FilterRuntime<TRow>, filterFn: ValuesFilter<TRow> | undefined) =>
      filterFn
        ? joinFilters(() => [runtime.filterFn, filterFn])
        : runtime.filterFn
  );
  const treeFilterOf = memoOne(
    (engine: FilterEngine, runtime: FilterRuntime<TRow>) =>
      treeFilter(engine, runtime)
  );
  // Facet counts for the checklist filters, when nothing else answered them:
  // a frontend tier has the rows in hand, so the counts come from the same
  // predicate the table filters with — every filter EXCEPT the one being
  // counted, which is what makes a checklist show what each choice yields.
  // Named by what the counts read, so a page turn or a sort keeps them.
  const facetsOf = memoOne(
    (
      engine: FilterEngine,
      rows: readonly TRow[] | undefined,
      extra: ExtraFilters,
      tree: QueryFilterGroup | undefined,
      { defs, registry }: FilterRuntime<TRow>,
      filterFn: ValuesFilter<TRow> | undefined,
      filterTreeFn: ((row: TRow, tree: QueryFilterGroup) => boolean) | undefined
    ): FacetMap | undefined => {
      if (!rows) return undefined;
      const keep = joinFilters<TRow, ExtraFilters>(() => [
        filterFn,
        boundFilter(filterTreeFn, tree),
      ]);
      return engine.computeFacets(defs, rows, extra, keep, registry);
    }
  );
  const joinFacets = memoOne(
    (source: TableSource<TRow>, facets: FacetMap | undefined) =>
      facets ? { ...source, facets } : source
  );

  return {
    plan(engine, config) {
      const runtime = runtimeOf(
        engine,
        config.columns,
        config.declaredFilters,
        config.locale,
        config.data,
        loadedOptions,
        extensionsOf(config.filterTypes, config.featureHost)
      );
      return {
        engineKey: engineKeyOf(engine),
        runtime,
        filterFn: combinedFilterOf(runtime, config.filterFn),
        filterTreeFn: treeFilterOf(engine, runtime),
      };
    },
    withFacets: (engine, source, { runtime, filterFn, filterTreeFn }) =>
      joinFacets(
        source,
        source.facets ??
          facetsOf(
            engine,
            source.allSearchedRows,
            source.extra,
            source.filterTree,
            runtime,
            filterFn,
            filterTreeFn
          )
      ),
    loadOptions: (defs) =>
      loader.load(defs, (key, options) => {
        loadedOptions = { ...loadedOptions, [key]: options };
        notify();
      }),
  };
}
