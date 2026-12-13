/**
 * A table link and the filter, sort and search controls bound through it.
 */
import type { FilterDef, SortDirection } from "@adapttable/core";
import {
  createTableLink,
  type FilterControl,
  filterControlOf,
  paginationControlOf,
  SEARCH_DEBOUNCE_MS,
  searchControlOf,
  type SortControl,
  sortControlOf,
  type TableLink,
  type TableRuntimeView,
  viewsControlOf,
} from "@adapttable/core/binding";
import {
  computed,
  onScopeDispose,
  reactive,
  type ShallowRef,
  shallowRef,
  watch,
} from "vue";

import type { StaticTableFeature } from "../features/tableFeature";
import { useFilterOptions } from "../filters/filterModels";
import { useSearchInput } from "../searchInput";
import { useScopeActivity } from "../store";

export type {
  FilterControl,
  FilterRangeControl,
  PaginationControl,
  SearchControl,
  SortControl,
  TableLink,
  ViewsControl,
} from "@adapttable/core/binding";

/** The table a link last published, followed for the life of the scope. */
function useLinkedView<TRow>(
  link: TableLink<TRow>
): Readonly<ShallowRef<TableRuntimeView<TRow> | undefined>> {
  const view = shallowRef(link.current());
  const stop = link.subscribe(() => {
    view.value = link.current();
  });
  onScopeDispose(stop);
  return view;
}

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
  const view = useLinkedView(link);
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

/**
 * The linked table's paging, for a pager the app draws: the page, the page
 * count, the page size and the sizes to offer, the row range and total, and
 * the setters. `page` and `limit` are writable, so `v-model` binds them. Its
 * fields are the props of each kit's `PaginationFooter`, so
 * `<PaginationFooter v-bind="pagination" />` draws the kit's own pager. Pair
 * it with `:pager="false"` to leave the table's pager out.
 *
 * @public
 */
export function usePagination<TRow>(link: TableLink<TRow>) {
  const view = useLinkedView(link);
  const control = computed(() => paginationControlOf(view.value));
  return reactive({
    get ready() {
      return control.value.ready;
    },
    get page() {
      return control.value.page;
    },
    set page(next: number) {
      control.value.onPageChange(next);
    },
    get totalPages() {
      return control.value.totalPages;
    },
    get limit() {
      return control.value.limit;
    },
    set limit(next: number) {
      control.value.onLimitChange(next);
    },
    get defaultLimit() {
      return control.value.defaultLimit;
    },
    get pageSizeOptions() {
      return control.value.pageSizeOptions;
    },
    get total() {
      return control.value.total;
    },
    get fromIndex() {
      return control.value.fromIndex;
    },
    get toIndex() {
      return control.value.toIndex;
    },
    onPageChange(page: number) {
      control.value.onPageChange(page);
    },
    onLimitChange(limit: number) {
      control.value.onLimitChange(limit);
    },
  });
}

/**
 * The linked table's sort: what the toolbar's "Sort by" select offers, the
 * active key and direction, and their setters. `value` is writable, so
 * `v-model` binds the key and keeps the direction.
 *
 * @public
 */
export function useSort<TRow>(link: TableLink<TRow>) {
  const view = useLinkedView(link);
  const control = computed(() => sortControlOf(view.value));
  return reactive({
    get ready() {
      return control.value.ready;
    },
    get options() {
      return control.value.options;
    },
    get value() {
      return control.value.value;
    },
    set value(next: SortControl["value"]) {
      control.value.set(next, control.value.direction);
    },
    get direction() {
      return control.value.direction;
    },
    set(key: string | undefined, direction?: SortDirection) {
      control.value.set(key, direction);
    },
    toggleDirection() {
      control.value.toggleDirection();
    },
    clear() {
      control.value.clear();
    },
  });
}

/**
 * Options for {@link useSearch}.
 *
 * @public
 */
export interface UseSearchOptions {
  /** How long typing pauses before the term commits. Defaults to 300 ms. */
  readonly debounceMs?: number;
}

/**
 * The linked table's search, typed like the toolbar's search box: `value` is
 * the typed text and writable, so `v-model` binds it; a typed term commits
 * after `debounceMs` or when the box loses focus, and `clear` commits an
 * empty search at once.
 *
 * @public
 */
export function useSearch<TRow>(
  link: TableLink<TRow>,
  options: UseSearchOptions = {}
) {
  const view = useLinkedView(link);
  const control = computed(() => searchControlOf(view.value));
  const active = useScopeActivity();
  const input = useSearchInput({
    committed: () => control.value.value,
    setSearch: (term) => control.value.set(term),
    delayMs: () => options.debounceMs ?? SEARCH_DEBOUNCE_MS,
    active: () => active.value,
  });
  return reactive({
    get ready() {
      return control.value.ready;
    },
    get value() {
      return input.value.value;
    },
    set value(next: string) {
      input.setValue(next);
    },
    set(text: string) {
      input.setValue(text);
    },
    clear() {
      input.commit("");
    },
  });
}

/**
 * The linked table's view mode and active row: the declared modes, the mode
 * shown, the active row, and their setters. `mode` is writable, so `v-model`
 * binds it. Not ready until the table composes `views()`.
 *
 * @public
 */
export function useViews<TRow>(link: TableLink<TRow>) {
  const view = useLinkedView(link);
  const control = computed(() => viewsControlOf(view.value));
  return reactive({
    get ready() {
      return control.value.ready;
    },
    get modes() {
      return control.value.modes;
    },
    get mode() {
      return control.value.mode;
    },
    set mode(key: string) {
      control.value.setMode(key);
    },
    setMode(key: string) {
      control.value.setMode(key);
    },
    get activeRowId() {
      return control.value.activeRowId;
    },
    setActiveRow(id: string | undefined) {
      control.value.setActiveRow(id);
    },
  });
}
