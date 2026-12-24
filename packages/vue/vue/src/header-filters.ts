import {
  coreHeaderFilters,
  FILTER_ENGINE_IMPL,
  FILTER_HEADER,
  filterDefForColumn,
} from "@adapttable/core/binding";
import type { FeatureMountContext, StaticTableFeature } from "@adapttable/vue";
import { computed, watch } from "vue";

import {
  headerFilterModelKey,
  type VueHeaderFilterControlProps,
} from "./layout/modelChannels";
function mountHeaderFilters<TRow>(context: FeatureMountContext<TRow>): void {
  const controls = computed(() => {
    const map = new Map<string, VueHeaderFilterControlProps<TRow>>();
    const runtime = context.filterRuntime.value;
    if (!runtime) return map;
    for (const column of context.table.columns.value) {
      const def = filterDefForColumn(runtime.defs, column.key);
      if (def)
        map.set(column.key, {
          def,
          source: context.table.source.value,
          registry: runtime.registry,
          labels: context.table.labels.value,
          dir: context.table.dir.value,
          closeOnSelect:
            context.options.value.closeHeaderFilterOnSelect === true,
        });
    }
    return map;
  });
  watch(
    controls,
    (value) =>
      context.state.set(headerFilterModelKey<TRow>(), { controls: value }),
    { immediate: true, flush: "sync" }
  );
}
/** Options for `headerFilters()`. */
export interface HeaderFiltersOptions {
  /**
   * Close a column's filter once a single-control choice is made, such as a
   * select's value. Off by default.
   */
  readonly closeOnSelect?: boolean;
}
export function headerFilters(
  options?: HeaderFiltersOptions
): StaticTableFeature {
  const core = coreHeaderFilters(options);
  return {
    ...core,
    apply: (input) => ({
      ...core.apply?.(input),
      filterEngine: FILTER_ENGINE_IMPL,
    }),
    mount: mountHeaderFilters,
    requiredSlots: [FILTER_HEADER],
  };
}
export type { StaticTableFeature } from "./features/tableFeature";
export type { FilterFieldOptions } from "./filters/filterFieldChrome";
export type {
  FilterPanelSurfaceProps,
  FilterTriggerProps,
} from "./filters/filterPanelChrome";
export * from "./filters/headerFilterChrome";
export type {
  HeaderFilterModel,
  VueHeaderFilterControlProps,
} from "./layout/modelChannels";
export {
  headerFilterModelKey,
  headerFilterSlotKey,
} from "./layout/modelChannels";

/** Preserve the existing core type-only surface through declaration bundling. */
export * from "./filters/filterHeaderControl";
export * from "./filters/filterHeaderRow";
export type { FilterHeaderControlProps } from "@adapttable/core/binding";
