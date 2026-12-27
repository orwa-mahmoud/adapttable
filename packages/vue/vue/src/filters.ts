import { type FilterDef, type FilterTypeSpec } from "@adapttable/core";
import {
  ACTIVE_FILTER_CHIPS,
  type ActiveFilterChip,
  activeFilterChips,
  type ChipLabelResolver,
  coreFilters,
  coreFilterTypes,
  drawnFilterDefs,
  featureStateKey,
  FILTER_RULES,
  type FilterRules,
  filterTreeConditionChips,
  filterTreeSnapshot,
  FilterTriggerToggleState,
  mergeFilterChips,
  removeFilterTreeNode,
  sameFilterTree,
  showSimpleFilterFields,
} from "@adapttable/core/binding";
import type {
  FeatureMountContext,
  NoCall,
  RowTypedFactory,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "@adapttable/vue";
import { computed, onScopeDispose, shallowRef, toValue, watch } from "vue";

import { FILTERS_PANEL } from "./features/toolbarEntries";
import type { FilterPanelModel } from "./filters/filterPanelChrome";
import { useFilterTier } from "./filters/filterTier";
export type { AdapterFiltersFeature } from "./filters/filterWidgets";
import type { AdapterFiltersFeature } from "./filters/filterWidgets";
import { FULLSCREEN_MODEL } from "./viewControls/contracts";
export const FILTER_VIEW =
  featureStateKey<FilterPanelModel<unknown>>("vue-filter-view");
export { filterViewKey } from "./layout/modelChannels";
import { filterViewKey } from "./layout/modelChannels";
import type { TableParts } from "./shell/tableParts";
/**
 * Whether the panel draws the per-field form. Header filters own the fields
 * where there is a header to hold them; the panel then keeps the AND/OR
 * builder.
 */
function panelDrawsFields<TRow>(context: FeatureMountContext<TRow>): boolean {
  const { headerFilters, filterFields } = context.options.value;
  return showSimpleFilterFields(
    headerFilters === true && !context.table.isMobile.value,
    filterFields
  );
}
function mountFilters<TRow>(context: FeatureMountContext<TRow>): void {
  const open = shallowRef(false);
  const fullscreen = context.state.get(FULLSCREEN_MODEL);
  let disposed = false;
  const mountedAnchor = shallowRef<HTMLElement | null>(null);
  onScopeDispose(() => {
    disposed = true;
    mountedAnchor.value = null;
  });
  const enabled = () => !disposed && context.active.value;
  const ownerRevision = shallowRef(0);
  const sourceOwner = () =>
    context.source.value.tableEngine ??
    context.source.value.setPage ??
    toValue(context.options.value.source) ??
    context.source.value;
  watch(
    [() => context.active.value, sourceOwner],
    ([live, owner], [, previousOwner]) => {
      if (!live || owner !== previousOwner) ownerRevision.value++;
    },
    { flush: "sync" }
  );
  // Child refs arrive before the parent activates. Registration is passive;
  // only the active feature may expose or act on the retained target.
  const anchor = computed(() => (enabled() ? mountedAnchor.value : null));
  const triggerRef = (element: HTMLElement | null) => {
    if (element === null || !disposed) mountedAnchor.value = element;
  };
  const toggle = new FilterTriggerToggleState();
  const openPanel = () => {
    if (enabled()) open.value = true;
  };
  const close = (reason?: "escape" | "outside" | "done") => {
    if (!enabled()) return;
    open.value = false;
    if (reason === "escape") anchor.value?.focus();
  };
  const currentFieldChips = () =>
    activeFilterChips({
      values: context.table.source.value.extra,
      labels: {
        ...context.filterRuntime.value?.filterLabels,
        ...context.options.value.filterLabels,
      },
      onChange: (key, value) => context.table.source.value.setExtra(key, value),
    });
  const removeFieldChip = (key: string) => {
    currentFieldChips()
      .find((chip) => chip.key === key)
      ?.onRemove();
  };
  const model = computed<FilterPanelModel<TRow> | undefined>(() => {
    const runtime = context.filterRuntime.value;
    if (!runtime) return undefined;
    const drawn = drawnFilterDefs(runtime.defs);
    const source = context.table.source.value;
    const labels = context.table.labels.value;
    const fieldChips = currentFieldChips();
    const revision = ownerRevision.value;
    const owner = sourceOwner();
    const definitions = new Map(runtime.defs.map((def) => [def.key, def.type]));
    const owns = () =>
      enabled() &&
      ownerRevision.value === revision &&
      sourceOwner() === owner &&
      context.filterRuntime.value?.defs.length === definitions.size &&
      context.filterRuntime.value.defs.every(
        (def) => definitions.get(def.key) === def.type
      );
    const tree = source.filterTree;
    const treeKey = tree ? filterTreeSnapshot(tree) : undefined;
    const ownFieldChips = fieldChips.map((chip) => ({
      ...chip,
      onRemove: () => {
        if (!owns()) return;
        removeFieldChip(chip.key);
      },
    }));
    const chips = [
      ...mergeFilterChips(ownFieldChips, context.options.value.extraChips),
      ...filterTreeConditionChips({
        tree,
        defs: runtime.defs,
        labels,
        registry: runtime.registry,
        onRemove: source.setFilterTree
          ? (path) => {
              const current = context.table.source.value;
              if (
                owns() &&
                current.filterTree &&
                sameFilterTree(current.filterTree, treeKey)
              )
                current.setFilterTree?.(
                  removeFilterTreeNode(current.filterTree, path)
                );
            }
          : undefined,
      }),
    ];
    const count = chips.length;
    const fields = panelDrawsFields(context);
    return {
      open: open.value,
      // A panel with neither the fields nor the builder has nothing to open.
      openPanel: fields || source.setFilterTree ? openPanel : undefined,
      mode:
        context.options.value.filtersMode === "drawer" ? "drawer" : "popover",
      dir: context.table.dir.value,
      labels,
      count,
      chips,
      defs: drawn,
      registry: runtime.registry,
      source,
      fields,
      tree:
        (context.options.value.filterTreeBuilder === true || !fields) &&
        source.setFilterTree
          ? {
              defs: drawn,
              source,
              labels,
              registry: runtime.registry,
              ...(fields ? {} : { defaultExpanded: true }),
            }
          : undefined,
      anchor: anchor.value,
      container: fullscreen.value?.container,
      close,
      clear: () => {
        if (owns()) context.table.clearFilters();
      },
      trigger: {
        label: labels.filters,
        count,
        attrs: {
          "aria-expanded": open.value,
          "aria-haspopup": "dialog",
          "data-adapttable-part": "filters-button",
        },
        triggerRef,
        onPointerDown: () => {
          if (enabled()) toggle.pointerDown(open.value);
        },
        onClick: () => {
          if (enabled() && toggle.click(open.value)) open.value = !open.value;
        },
      },
    };
  });
  watch(model, (value) => context.state.set(filterViewKey<TRow>(), value), {
    immediate: true,
    flush: "sync",
  });
}
export interface FiltersOptions {
  readonly mode?: "popover" | "drawer";
  /** Include the optional advanced AND/OR builder using the adapter's Tree slot. */
  readonly tree?: boolean;
  /**
   * Draw the per-field form in the panel. Default on, except beside
   * `headerFilters()` while the table draws header cells, which then hold the
   * fields. `false` leaves only the AND/OR builder there, opened; `true` keeps
   * the fields in the panel everywhere.
   */
  readonly fields?: boolean;
  /** Chips for state the app keeps itself, drawn with the filter chips. */
  readonly extraChips?: readonly ActiveFilterChip[];
  /** Chip labels by filter key, over the ones the filters declare. */
  readonly filterLabels?: Readonly<Record<string, ChipLabelResolver>>;
}
/**
 * The filters feature on `engine`. `filters` passes the complete registry.
 * `filtersDeclared` passes the engine built from the types a table declares.
 *
 * @param engine - The filter engine the table runs.
 * @returns The feature factory.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function filtersOn(
  engine: FilterRules
): RowTypedFactory<AdapterFiltersFeature> {
  const onEngine: AdapterFiltersFeature = <TRow>(
    defs: readonly FilterDef<TRow>[] = [],
    options: FiltersOptions = {}
  ): TableFeature<TRow> => {
    const base = coreFilters<TRow>(defs);
    return {
      id: base.id,
      labels: base.labels,
      apply: () => ({
        filters: defs,
        filterEngine: engine,
        ...({ filterTier: useFilterTier } satisfies TableParts),
        filtersMode: options.mode,
        filterTreeBuilder: options.tree,
        filterFields: options.fields,
        extraChips: options.extraChips,
        filterLabels: options.filterLabels,
      }),
      mount: mountFilters,
      requiredSlots: [FILTERS_PANEL, ACTIVE_FILTER_CHIPS],
    };
  };
  return onEngine as RowTypedFactory<AdapterFiltersFeature>;
}

/** The row is the table's own when the feature is written inside it. @public */
export function filters<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** Declarative filters on the complete filter engine.
 *
 * @public
 */
export function filters<TRow>(
  defs?: readonly FilterDef<TRow>[],
  options?: FiltersOptions
): TableFeature<TRow>;
export function filters<TRow>(
  defs: readonly FilterDef<TRow>[] = [],
  options: FiltersOptions = {}
): TableFeature<TRow> {
  return filtersOn(FILTER_RULES)<TRow>(defs, options);
}
export function filterTypes(
  specs: readonly FilterTypeSpec[]
): StaticTableFeature {
  return coreFilterTypes(specs);
}
export type { StaticTableFeature, TableFeature } from "./features/tableFeature";
export * from "./filters/checklistChrome";
export * from "./filters/filterChipsChrome";
export * from "./filters/filterFieldChrome";
export * from "./filters/filterModels";
export * from "./filters/filterPanelChrome";
export * from "./filters/filterTreeChrome";
export type {
  FilterDef,
  FilterFormSource,
  FilterOption,
  FilterRuntime,
  FilterTypeRegistry,
  FilterTypeSpec,
  TableLabels,
} from "@adapttable/core";
export {
  defaultFilterRegistry,
  filterLabel,
  filterWidgetKind,
} from "@adapttable/core";
export { resolveLabels } from "@adapttable/core/locale";
