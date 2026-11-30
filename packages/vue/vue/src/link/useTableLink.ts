/**
 * A table link and the filter control bound through it.
 */
import type { FilterDef } from "@adapttable/core";
import {
  createTableLink,
  type FilterControl,
  filterControlOf,
  type FilterRangeControl,
  type TableLink,
} from "@adapttable/core/binding";
import { computed, onScopeDispose, reactive, shallowRef, watch } from "vue";

import type { StaticTableFeature } from "../features/tableFeature";
import { useFilterOptions } from "../filters/filterModels";

export type { FilterControl, FilterRangeControl, TableLink };

/**
 * One link for one table. Compose `feature` into that table's features.
 *
 * @public
 */
export function useTableLink<TRow>(): TableLink<TRow> & {
  readonly feature: StaticTableFeature;
} {
  const link = createTableLink<TRow>();
  const feature: StaticTableFeature = {
    id: "table-link",
    mount(context) {
      // Each mounted table claims the link for itself; a second one throws.
      const owner = {};
      link.claim(owner);
      const stop = watch(
        () => context.runtime.view(),
        (view) => link.publish(view as Parameters<typeof link.publish>[0]),
        { immediate: true }
      );
      return () => {
        stop();
        link.publish(undefined);
        link.release(owner);
      };
    },
  };
  return {
    current: link.current,
    publish: link.publish,
    subscribe: link.subscribe,
    revision: link.revision,
    feature,
  };
}

/**
 * The live filter `key`. `value` is writable, so `v-model` binds to it.
 *
 * @public
 */
export function useFilter<TRow>(link: TableLink<TRow>, key: string) {
  const view = shallowRef(link.current());
  const stop = link.subscribe(() => {
    view.value = link.current();
  });
  onScopeDispose(stop);
  const control = computed(() => filterControlOf(view.value, key));
  // The table keeps an async list as its loader, memoized per table, so the
  // list is read the way the Filters popover reads it: the loader runs once.
  const definition = computed<FilterDef>(
    () =>
      view.value?.filterDefs?.find((candidate) => candidate.key === key) ?? {
        key,
        type: "select",
      }
  );
  const loaded = useFilterOptions(definition);
  return reactive({
    get ready() {
      return control.value.ready;
    },
    get key() {
      return control.value.key;
    },
    get label() {
      return control.value.label;
    },
    get type() {
      return control.value.type;
    },
    get placeholder() {
      return control.value.placeholder;
    },
    get options() {
      return control.value.loadingOptions
        ? loaded.value.options
        : control.value.options;
    },
    get loadingOptions() {
      return control.value.loadingOptions && loaded.value.loading;
    },
    get value() {
      return control.value.value;
    },
    set value(next: FilterControl["value"]) {
      control.value.set(next);
    },
    get active() {
      return control.value.active;
    },
    set(value: FilterControl["value"]) {
      control.value.set(value);
    },
    clear() {
      control.value.clear();
    },
    get range() {
      return control.value.range;
    },
  });
}
