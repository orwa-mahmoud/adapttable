/**
 * The filter-tree / facet / registry engine.
 *
 * Lives on `@adapttable/<kit>/filters`. The DataTable root never imports
 * this module — only the filters feature's provider does.
 */

import type { ColumnMetadata, ExtraFilters } from "../contracts/columns";
import type { FacetMap, QueryFilterGroup } from "../contracts/query";
import {
  applyFilterExtends,
  type FeatureHostState,
} from "../features/currentHost";
import { readFilterTreesWith } from "../selection/selectionBindingState";
import { devWarn } from "../utils/devWarn";
import { getPath } from "../utils/path";
import { stableKey } from "../utils/stableKey";
import { computeFilterFacets } from "./facets";
import { defaultFilterRegistry } from "./filterBuiltins";
import {
  buildFilterRuntime,
  type FilterDef,
  type FilterRuntime,
  materializeAutoOptions,
  resolveFilterDefs,
} from "./filterDefs";
import {
  createFilterRegistry,
  type FilterTypeRegistry,
  type FilterTypeSpec,
  type FilterWidgetKind,
  withFilterType,
} from "./filterRegistry";
import { evaluateFilterTree, prepareFilterTree } from "./filterTree";
import { filterTreeKey } from "./filterTreeKey";
import { createTableFilters, type TableFilters } from "./tableFilters";

/**
 * Functions the lean data hook calls only when filters are composed.
 *
 * @public
 */
export interface FilterEngine {
  /** The filter half of one table's data controller. */
  createTableFilters<TRow>(notify: () => void): TableFilters<TRow>;
  buildRuntime<TRow>(input: {
    columns: readonly ColumnMetadata<TRow>[];
    declaredFilters: readonly FilterDef<TRow>[] | undefined;
    locale: string | undefined;
    data: readonly TRow[];
    /**
     * `false` when `data` stands in for rows the table does not hold, so
     * `options: "auto"` has nothing to read and stays as it is written.
     */
    holdsRows?: boolean;
    loadedOptions: Record<string, readonly { value: string; label: string }[]>;
    filterTypes: readonly FilterTypeSpec[] | undefined;
    featureHost: FeatureHostState | undefined;
    optionCache: Map<
      string,
      () => Promise<readonly { value: string; label: string }[]>
    >;
  }): FilterRuntime<TRow>;
  evaluateTree<TRow>(
    tree: QueryFilterGroup,
    row: TRow,
    defs: readonly FilterDef<TRow>[],
    registry: FilterTypeRegistry
  ): boolean;
  computeFacets<TRow>(
    defs: readonly FilterDef<TRow>[],
    rows: readonly TRow[],
    extra: ExtraFilters,
    keep: (row: TRow, extra: ExtraFilters) => boolean,
    registry: FilterTypeRegistry
  ): FacetMap;
}

/**
 * A filter engine's rules alone, for a binding that runs a table's filters
 * itself: the runtime, the filter tree and facet counts.
 *
 * @public
 */
export type FilterRules = Omit<FilterEngine, "createTableFilters">;

// Callback identities belong to the optional engine, so plain tables do not
// carry the authored-filter encoder. Weak keys never keep a callback alive.
const references = /* @__PURE__ */ new WeakMap<object, number>();
let nextReference = 0;

function reference(value: object): number {
  const existing = references.get(value);
  if (existing !== undefined) return existing;
  const next = ++nextReference;
  references.set(value, next);
  return next;
}

/** Encode authored callbacks by identity without confusing them with data values. */
function filterSemanticValue(value: unknown): unknown {
  if (typeof value === "function") return ["function", reference(value)];
  if (Array.isArray(value)) {
    return ["array", value.map((entry) => filterSemanticValue(entry))];
  }
  if (value !== null && typeof value === "object") {
    return [
      "object",
      Object.fromEntries(
        Object.entries(value).map(([key, entry]) => [
          key,
          filterSemanticValue(entry),
        ])
      ),
    ];
  }
  return value === undefined ? ["undefined"] : ["value", value];
}

/** Fingerprint declarations before row-dependent options or closures exist. */
function filterSemanticKey<TRow>(
  input: Parameters<typeof FILTER_ENGINE_IMPL.buildRuntime<TRow>>[0]
): string {
  const declared = input.declaredFilters ?? [];
  const overridden = new Set(declared.map((def) => def.key));
  return stableKey(
    filterSemanticValue({
      filters: declared,
      columns: input.columns
        .filter((column) => column.filter && !overridden.has(column.key))
        .map((column) => ({
          key: column.key,
          filter: column.filter,
          i18n: column.i18n,
          label: typeof column.header === "string" ? column.header : undefined,
        })),
      // A listed filter reads the localized field of the column it names.
      paths: input.columns
        .filter((column) => column.i18n && overridden.has(column.key))
        .map((column) => ({ key: column.key, i18n: column.i18n })),
      locale: input.locale,
      types: input.filterTypes ?? [],
      registered: input.featureHost?.filterTypes ?? [],
      extended: input.featureHost?.filterExtends ?? [],
      loadedOptions: input.loadedOptions,
    })
  );
}

/** One row evaluates the tree; a pass over the rows prepares it once. */
const TREE_RULE = /* @__PURE__ */ Object.assign(
  <TRow>(
    tree: QueryFilterGroup,
    row: TRow,
    defs: readonly FilterDef<TRow>[],
    registry: FilterTypeRegistry
  ) => evaluateFilterTree(tree, row, defs, registry),
  { prepare: prepareFilterTree }
);

/**
 * The rules of a filter engine whose built-in types are `builtIns`. A bundle
 * that uses them alone holds no code of {@link TableFilters}.
 *
 * @param builtIns - The built-in types the table's widgets carry.
 * @returns The rules.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createFilterRules(builtIns: FilterTypeRegistry): FilterRules {
  return {
    buildRuntime: (input) => buildRuntimeOn(builtIns, input),
    evaluateTree: TREE_RULE,
    computeFacets: computeFilterFacets,
  };
}

/**
 * A filter engine whose built-in types are `builtIns`. Host `filterTypes` and
 * feature registrations layer on top, as on the full engine.
 *
 * @param builtIns - The built-in types the table's widgets carry.
 * @returns The engine.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createFilterEngine(builtIns: FilterTypeRegistry): FilterEngine {
  return { ...createFilterRules(builtIns), createTableFilters };
}

/**
 * The engine for a filters feature's widgets: the built-in types those
 * widgets carry, nothing else. A widget that names no rules adds no type.
 *
 * @param widgets - The widgets the filters form draws with.
 * @returns The engine.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function filterEngineForWidgets(
  widgets: readonly { readonly specs?: readonly FilterTypeSpec[] }[]
): FilterEngine {
  return createFilterEngine(
    createFilterRegistry(widgets.flatMap((widget) => widget.specs ?? []))
  );
}

/**
 * The engine's rules for the filter types a table declares, for a binding that
 * runs the filters itself. Widget `specs` are
 * ignored: the registry is `specs` alone. A spec with no `render` whose
 * widget kind none of `widgets` draw throws, naming the type. A type that
 * is not in `specs` stays out of the engine; a filter of that type warns,
 * matches every row, draws no field and shows no chip. Host `filterTypes`
 * still layer on top, as on the full engine.
 *
 * @param widgets - The widgets the filters form draws with.
 * @param specs - The types the table declares, such as `textFilterSpecs()`.
 * @returns The rules.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function filterRulesForDeclared(
  widgets: readonly { readonly kinds: readonly FilterWidgetKind[] }[],
  specs: readonly FilterTypeSpec[]
): FilterRules {
  const drawn = new Set<FilterWidgetKind>(
    widgets.flatMap((widget) => widget.kinds)
  );
  const unsupported = specs.filter(
    (spec) => spec.render === undefined && !drawn.has(spec.widget)
  );
  if (unsupported.length > 0) {
    const listed = unsupported
      .map((spec) => `"${spec.type}" draws "${spec.widget}"`)
      .join("; ");
    const kinds = unsupported.length === 1 ? "that kind" : "those kinds";
    throw new Error(
      `AdaptTable: filtersDeclared was given ${listed}, and none of the composed widgets draw ${kinds}. Pass the widget for each declared type, or give the spec its own render.`
    );
  }
  return createFilterRules(createFilterRegistry(specs));
}

/**
 * The engine for the filter types a table declares: the rules of
 * {@link filterRulesForDeclared}, which checks and holds the same types, with
 * the filter half of the table's data controller.
 *
 * @param widgets - The widgets the filters form draws with.
 * @param specs - The types the table declares, such as `textFilterSpecs()`.
 * @returns The engine.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function filterEngineForDeclared(
  widgets: readonly { readonly kinds: readonly FilterWidgetKind[] }[],
  specs: readonly FilterTypeSpec[]
): FilterEngine {
  return { ...filterRulesForDeclared(widgets, specs), createTableFilters };
}

/** How many rows are looked at before a filter's key is said to be on none. */
const ROWS_LOOKED_AT = 20;

/**
 * Say in development when a column computes its cell with `accessor` and its
 * filter reads a key no row has: every filter on it would leave no rows.
 */
function warnKeylessFilters<TRow>(
  defs: readonly FilterDef<TRow>[],
  columns: readonly ColumnMetadata<TRow>[],
  data: readonly TRow[],
  builtIns: FilterTypeRegistry
): void {
  devWarn(() => {
    const rows = data.slice(0, ROWS_LOOKED_AT);
    if (rows.length === 0) return [];
    return defs.flatMap((def) => {
      const column = columns.find((candidate) => candidate.key === def.key);
      // A type of the host's own reads the row as it likes.
      if (!column?.accessor || def.getValue || !builtIns.has(def.type)) {
        return [];
      }
      if (rows.some((row) => getPath(row, def.key) !== undefined)) return [];
      return [
        `the filter on "${def.key}" reads \`row.${def.key}\`, which no row has: its column computes the cell with \`accessor\`. Add \`getValue: (row) => …\` to the filter.`,
      ];
    });
  });
}

function buildRuntimeOn<TRow>(
  builtIns: FilterTypeRegistry,
  input: Parameters<FilterEngine["buildRuntime"]>[0] & {
    readonly columns: readonly ColumnMetadata<TRow>[];
  }
): FilterRuntime<TRow> {
  const {
    columns,
    declaredFilters,
    locale,
    data,
    loadedOptions,
    filterTypes,
    featureHost,
    optionCache,
  } = input;
  readFilterTreesWith(filterTreeKey);
  const filterKey = filterSemanticKey(input);
  const defs = resolveFilterDefs(columns, declaredFilters, locale);
  if (input.holdsRows !== false) {
    warnKeylessFilters(defs, columns, data, builtIns);
  }
  const materialized =
    input.holdsRows === false ? defs : materializeAutoOptions(defs, data);
  const withAsync = materialized.map((def) => {
    if (typeof def.options !== "function") return def;
    const loaded = loadedOptions[def.key];
    if (loaded) return { ...def, options: loaded };
    let cached = optionCache.get(def.key);
    if (!cached) {
      const original = def.options;
      let inFlight: Promise<
        readonly { value: string; label: string }[]
      > | null = null;
      cached = () => (inFlight ??= original());
      optionCache.set(def.key, cached);
    }
    return { ...def, options: cached };
  });
  return {
    ...buildFilterRuntime(
      withAsync,
      applyFilterExtends(
        (filterTypes ?? []).reduce(
          (registry, spec) => withFilterType(registry, spec),
          builtIns
        ),
        featureHost
      )
    ),
    filterKey,
  };
}

/**
 * The full engine: every built-in type. Imported only from the filters
 * feature that draws every widget.
 *
 * @public
 */
export const FILTER_ENGINE_IMPL: FilterEngine =
  /* @__PURE__ */ createFilterEngine(defaultFilterRegistry);

/**
 * The full engine's rules alone: every built-in type, without the filter half
 * of a table's data controller.
 *
 * @public
 */
export const FILTER_RULES: FilterRules = /* @__PURE__ */ createFilterRules(
  defaultFilterRegistry
);
