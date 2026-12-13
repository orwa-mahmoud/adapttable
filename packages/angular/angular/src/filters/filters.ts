/**
 * Declarative filters for Angular: the runtime core derives from the
 * definitions (the predicate, the URL keys, the chip labels), the chips for
 * what is active, and the per-field widgets a kit's form draws — as signals.
 *
 * Built only when a table composes `filters(...)`; a table without it never
 * calls any of this.
 */
import {
  type ActiveFilterChip,
  type BooleanFieldWidget,
  type ColumnMetadata,
  type ExtraFilters,
  type FilterDef,
  type FilterRuntime,
  type FilterTypeSpec,
  type QueryFilterGroup,
  type RangeFieldWidget,
  type RangeOp,
  type TableLabels,
  type TableSource,
  type TextFieldWidget,
  type TextOp,
} from "@adapttable/core";
import {
  booleanFilterWidget,
  type FeatureHostState,
  FILTER_ENGINE_IMPL,
  initialRangeFilterOp,
  initialTextFilterOp,
  rangeFilterWidget,
  textFilterWidget,
} from "@adapttable/core/binding";
import {
  computed,
  linkedSignal,
  type Signal,
  signal,
  untracked,
} from "@angular/core";

import { type MaybeSignal, readMaybe } from "../store";
import { activeFilterChipsFor } from "./activeFilterChips";

/**
 * Options for {@link filterRuntimeFor}.
 *
 * @public
 */
export interface FilterRuntimeOptions<TRow> {
  /** The table's columns; a column's `filter` becomes a definition. */
  readonly columns: MaybeSignal<readonly ColumnMetadata<TRow>[]>;
  /** The declared definitions, from `filters(defs)`. */
  readonly defs: readonly FilterDef<TRow>[] | undefined;
  /** Every row, for `options: "auto"`. */
  readonly data: MaybeSignal<readonly TRow[]>;
  /** Custom filter types, from `filterTypes(...)`. */
  readonly filterTypes?: readonly FilterTypeSpec[];
  /** Active locale for columns that read by `i18n` path. */
  readonly locale?: Signal<string | undefined>;
  /** The table's feature host, once it has one. */
  readonly featureHost?: Signal<FeatureHostState | undefined>;
}

/**
 * The derived filter runtime.
 *
 * @public
 */
export interface TableFilters<TRow> {
  /** The merged definitions, the registry, the chip labels and the predicate. */
  readonly runtime: Signal<FilterRuntime<TRow>>;
  /** The predicate over the filter bag, for `injectFrontendData`'s `filterFn`. */
  readonly filterFn: (row: TRow, extra: ExtraFilters) => boolean;
  /** The predicate over the filter tree, for `filterTreeFn`. */
  readonly filterTreeFn: (row: TRow, tree: QueryFilterGroup) => boolean;
  /** Filter keys whose URL values are lists, for the URL state. */
  readonly arrayExtraKeys: readonly string[];
  /** Filter keys whose URL values are numbers, for the URL state. */
  readonly numberExtraKeys: readonly string[];
}

/**
 * The filter runtime for a table's definitions and columns.
 *
 * @param options - See {@link FilterRuntimeOptions}.
 * @returns The runtime; see {@link TableFilters}.
 *
 * @public
 */
export function filterRuntimeFor<TRow>(
  options: FilterRuntimeOptions<TRow>
): TableFilters<TRow> {
  const optionCache = new Map<
    string,
    () => Promise<readonly { value: string; label: string }[]>
  >();
  const runtime = computed(() =>
    FILTER_ENGINE_IMPL.buildRuntime({
      columns: readMaybe(options.columns),
      declaredFilters: options.defs,
      locale: options.locale?.(),
      data: readMaybe(options.data),
      loadedOptions: {},
      filterTypes: options.filterTypes,
      featureHost: options.featureHost?.(),
      optionCache,
    })
  );
  // The URL store reads its list and number keys once, when it is made.
  const first = untracked(runtime);
  return {
    runtime,
    filterFn: (row, extra) => runtime().filterFn(row, extra),
    filterTreeFn: (row, tree) => {
      const current = runtime();
      return FILTER_ENGINE_IMPL.evaluateTree(
        tree,
        row,
        current.defs,
        current.registry
      );
    },
    arrayExtraKeys: first.arrayExtraKeys,
    numberExtraKeys: first.numberExtraKeys,
  };
}

/**
 * The chips for every active filter — the bag's and the tree's, then the
 * host's own — and how many filters are set.
 *
 * @param source - The table's source.
 * @param runtime - The filter runtime.
 * @param labels - Resolved labels.
 * @param extraChips - The host's own chips, appended.
 * @returns The chips and the count.
 *
 * @public
 */
export function filterChipsFor<TRow>(
  source: Signal<TableSource<TRow>>,
  runtime: Signal<FilterRuntime<TRow>>,
  labels: Signal<Required<TableLabels>>,
  extraChips: MaybeSignal<readonly ActiveFilterChip[]> = []
): Signal<{
  readonly chips: readonly ActiveFilterChip[];
  readonly count: number;
}> {
  return activeFilterChipsFor(source, runtime, labels, extraChips);
}

/**
 * A filter's choices, resolved: a static list as is, an async loader's once
 * it settles, and nothing for `"auto"` on a tier without every row.
 *
 * @public
 */
export type { FilterOptionsState } from "./filterOptions";
export { injectFilterOptions } from "./filterOptions";

/**
 * A text filter's field: its operator, kept while the value is empty, and
 * the value, written to the filter bag. The definition and the source may be
 * a component's inputs: nothing is read until the field is.
 *
 * @public
 */
export function textFilterFor<TRow>(
  def: MaybeSignal<FilterDef<TRow>>,
  source: Signal<TableSource<TRow>>
): Signal<TextFieldWidget> {
  const chosen = signal<TextOp | undefined>(undefined);
  const setOp = (next: TextOp): void => {
    chosen.set(next);
  };
  return computed(() => {
    const current = readMaybe(def);
    const op = chosen() ?? initialTextFilterOp(current, source().extra);
    return textFilterWidget(current, source(), op, setOp);
  });
}

/**
 * A number or date range filter's field: its operator and its bounds.
 *
 * @public
 */
export function rangeFilterFor<TRow>(
  def: MaybeSignal<FilterDef<TRow>>,
  source: Signal<TableSource<TRow>>
): Signal<RangeFieldWidget> {
  // A local operator preview survives unrelated table updates, but restoring
  // a view or clearing this filter replaces it with the persisted operator.
  const persisted = computed(
    () => {
      const current = readMaybe(def);
      const op = initialRangeFilterOp(current, source().extra);
      const widget = rangeFilterWidget(current, source(), op);
      return {
        key: current.key,
        type: current.type,
        op,
        a: widget.a,
        b: widget.b,
      };
    },
    {
      equal: (left, right) =>
        left.key === right.key &&
        left.type === right.type &&
        left.op === right.op &&
        left.a === right.a &&
        left.b === right.b,
    }
  );
  const chosen = linkedSignal(() => persisted().op);
  const setOp = (next: RangeOp | undefined): void => {
    chosen.set(next);
  };
  return computed(() => {
    const current = readMaybe(def);
    return { ...rangeFilterWidget(current, source(), chosen()), setOp };
  });
}

/**
 * A yes/no filter's field.
 *
 * @public
 */
export function booleanFilterFor<TRow>(
  def: MaybeSignal<FilterDef<TRow>>,
  source: Signal<TableSource<TRow>>
): Signal<BooleanFieldWidget> {
  return computed(() => booleanFilterWidget(readMaybe(def), source()));
}
