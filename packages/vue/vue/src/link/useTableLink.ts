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
import { useLinkedControl, useSettledOptions } from "./linkedControl";

export type {
  FilterControl,
  FilterRangeControl,
  PaginationControl,
  SearchControl,
  SortControl,
  TableLink,
  ViewsControl,
} from "@adapttable/core/binding";

/** Publishes the mounted table's state as it is now, by the link it is on. */
const publishers = new WeakMap<object, () => void>();

/** The table a link last published, followed for the life of the scope. */
function useLinkedView<TRow>(link: TableLink<TRow>): {
  readonly view: Readonly<ShallowRef<TableRuntimeView<TRow> | undefined>>;
  /**
   * Change the table and read it again at once: the table publishes with
   * Vue's next flush, and a handler may read or write the control before it.
   */
  readonly change: (run: () => void) => void;
} {
  const view = shallowRef(link.current());
  const stop = link.subscribe(() => {
    view.value = link.current();
  });
  onScopeDispose(stop);
  return {
    view,
    change: (run) => {
      run();
      publishers.get(link)?.();
    },
  };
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
      const read = () => context.runtime.view();
      const publish = (view: ReturnType<typeof read>): void =>
        link.publish(view as Parameters<typeof link.publish>[0]);
      const stop = watch(read, publish, { immediate: true });
      publishers.set(linked, () => publish(read()));
      return () => {
        stop();
        publishers.delete(linked);
        link.publish(undefined);
        link.release(owner);
      };
    },
  };
  const linked = {
    current: link.current,
    publish: link.publish,
    subscribe: link.subscribe,
    revision: link.revision,
    feature,
  };
  return linked;
}

/**
 * The live filter `key`. `value` is writable, so `v-model` binds to it.
 *
 * @public
 */
export function useFilter<TRow>(link: TableLink<TRow>, key: string) {
  const { view, change } = useLinkedView(link);
  const latest = () => filterControlOf(view.value, key);
  const control = useLinkedControl(latest);
  // The table keeps an async list as its loader, memoized per table, so the
  // list is read the way the Filters popover reads it: the loader runs once.
  const definition = computed<FilterDef>(
    () =>
      view.value?.filterDefs?.find((candidate) => candidate.key === key) ?? {
        key,
        type: "select",
      }
  );
  const loaded = useSettledOptions(useFilterOptions(definition));
  const range = computed((): FilterControl["range"] => {
    const bounds = control.value.range;
    return (
      bounds && {
        ...bounds,
        setStart: (value) => change(() => latest().range?.setStart(value)),
        setEnd: (value) => change(() => latest().range?.setEnd(value)),
      }
    );
  });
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
      change(() => latest().set(next));
    },
    get active() {
      return control.value.active;
    },
    set(value: FilterControl["value"]) {
      change(() => latest().set(value));
    },
    clear() {
      change(() => latest().clear());
    },
    get range() {
      return range.value;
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
  const { view, change } = useLinkedView(link);
  const latest = () => paginationControlOf(view.value);
  const control = useLinkedControl(latest);
  return reactive({
    get ready() {
      return control.value.ready;
    },
    get page() {
      return control.value.page;
    },
    set page(next: number) {
      change(() => latest().onPageChange(next));
    },
    get totalPages() {
      return control.value.totalPages;
    },
    get limit() {
      return control.value.limit;
    },
    set limit(next: number) {
      change(() => latest().onLimitChange(next));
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
      change(() => latest().onPageChange(page));
    },
    onLimitChange(limit: number) {
      change(() => latest().onLimitChange(limit));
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
  const { view, change } = useLinkedView(link);
  const latest = () => sortControlOf(view.value);
  const control = useLinkedControl(latest);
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
      change(() => latest().set(next, latest().direction));
    },
    get direction() {
      return control.value.direction;
    },
    set(key: string | undefined, direction?: SortDirection) {
      change(() => latest().set(key, direction));
    },
    toggleDirection() {
      change(() => latest().toggleDirection());
    },
    clear() {
      change(() => latest().clear());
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
  const { view, change } = useLinkedView(link);
  const latest = () => searchControlOf(view.value);
  const control = useLinkedControl(latest);
  const active = useScopeActivity();
  const input = useSearchInput({
    committed: () => control.value.value,
    setSearch: (term) => change(() => latest().set(term)),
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
  const { view, change } = useLinkedView(link);
  const latest = () => viewsControlOf(view.value);
  const control = useLinkedControl(latest);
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
      change(() => latest().setMode(key));
    },
    setMode(key: string) {
      change(() => latest().setMode(key));
    },
    get activeRowId() {
      return control.value.activeRowId;
    },
    setActiveRow(id: string | undefined) {
      change(() => latest().setActiveRow(id));
    },
  });
}
