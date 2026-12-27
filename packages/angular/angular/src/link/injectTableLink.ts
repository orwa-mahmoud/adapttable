/**
 * A table link and the filter, sort and search controls bound through it.
 */
import type { AdaptTableFeature } from "@adapttable/angular";
import type { FilterValue, SortDirection } from "@adapttable/core";
import {
  createTableLink,
  filterControlOf,
  type PaginationControl,
  paginationControlOf,
  SEARCH_DEBOUNCE_MS,
  searchControlOf,
  sortControlOf,
  type TableLink,
  type TableRuntimeView,
  viewsControlOf,
} from "@adapttable/core/binding";
import {
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  type Signal,
  signal,
} from "@angular/core";

import { keepingPagerFocus } from "../focus/pagerFocus";
import { createSearchInput } from "../searchInput";

export type {
  FilterControl,
  FilterRangeControl,
  PaginationControl,
  SearchControl,
  SortControl,
  TableLink,
  ViewsControl,
} from "@adapttable/core/binding";

/** The table a link last published, followed until the injector is destroyed. */
function injectLinkedView<TRow>(
  link: TableLink<TRow>
): Signal<TableRuntimeView<TRow> | undefined> {
  const view = signal(link.current());
  const stop = link.subscribe(() => view.set(link.current()));
  inject(DestroyRef).onDestroy(stop);
  return view.asReadonly();
}

/**
 * One link for one table. Compose `feature` into that table's features.
 *
 * @public
 */
export function injectTableLink<TRow>(): TableLink<TRow> & {
  readonly feature: AdaptTableFeature;
} {
  const link = createTableLink<TRow>();
  const feature: AdaptTableFeature = {
    id: "table-link",
    mount(context) {
      // Each mounted table claims the link for itself; a second one throws.
      const owner = {};
      link.claim(owner);
      const watcher = effect(() => {
        link.publish(
          context.runtime.view() as Parameters<typeof link.publish>[0]
        );
      });
      let released = false;
      const release = (): void => {
        if (released) return;
        released = true;
        watcher.destroy();
        link.publish(undefined);
        link.release(owner);
      };
      context.injector.get(DestroyRef).onDestroy(release);
      return release;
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

/** One field of a control snapshot, read as a signal. */
function field<TControl, T>(
  control: Signal<TControl>,
  read: (value: TControl) => T
): Signal<T> {
  return computed(() => read(control()));
}

/**
 * The live filter `key`. Each field is a signal; the setters are functions.
 *
 * @public
 */
export function injectFilter<TRow>(link: TableLink<TRow>, key: string) {
  const view = injectLinkedView(link);
  const control = computed(() => filterControlOf(view(), key));
  return {
    ready: field(control, (value) => value.ready),
    key: field(control, (value) => value.key),
    label: field(control, (value) => value.label),
    type: field(control, (value) => value.type),
    placeholder: field(control, (value) => value.placeholder),
    options: field(control, (value) => value.options),
    loadingOptions: field(control, (value) => value.loadingOptions),
    value: field(control, (value) => value.value),
    active: field(control, (value) => value.active),
    set: (value: FilterValue) => control().set(value),
    clear: () => control().clear(),
    range: field(control, (value) => value.range),
  };
}

/**
 * The linked table's sort: what the toolbar's "Sort by" select offers, the
 * active key and direction as signals, and their setters.
 *
 * @public
 */
export function injectSort<TRow>(link: TableLink<TRow>) {
  const view = injectLinkedView(link);
  const control = computed(() => sortControlOf(view()));
  return {
    ready: field(control, (value) => value.ready),
    options: field(control, (value) => value.options),
    value: field(control, (value) => value.value),
    direction: field(control, (value) => value.direction),
    set: (key: string | undefined, direction?: SortDirection) =>
      control().set(key, direction),
    toggleDirection: () => control().toggleDirection(),
    clear: () => control().clear(),
  };
}

/**
 * The linked table's paging as signals, for a pager the app draws: the page,
 * the page count, the page size and the sizes to offer, the row range and
 * total, and the setters. Pair it with `[pager]="false"` to leave the table's
 * pager out, and feed each kit's pager component from it.
 *
 * @public
 */
export function injectPagination<TRow>(link: TableLink<TRow>) {
  const view = injectLinkedView(link);
  const injector = inject(Injector);
  const control = computed((): PaginationControl => {
    const paging = paginationControlOf(view());
    return {
      ...paging,
      onPageChange: keepingPagerFocus(paging.onPageChange, injector),
    };
  });
  return {
    ready: field(control, (value) => value.ready),
    page: field(control, (value) => value.page),
    totalPages: field(control, (value) => value.totalPages),
    limit: field(control, (value) => value.limit),
    defaultLimit: field(control, (value) => value.defaultLimit),
    pageSizeOptions: field(control, (value) => value.pageSizeOptions),
    total: field(control, (value) => value.total),
    fromIndex: field(control, (value) => value.fromIndex),
    toIndex: field(control, (value) => value.toIndex),
    onPageChange: (page: number) => control().onPageChange(page),
    onLimitChange: (limit: number) => control().onLimitChange(limit),
    /** The whole control, for a kit pager component's `pagination` input. */
    control,
  };
}

/**
 * Options for {@link injectSearch}.
 *
 * @public
 */
export interface InjectSearchOptions {
  /** How long typing pauses before the term commits. Defaults to 300 ms. */
  readonly debounceMs?: number;
}

/**
 * The linked table's search, typed like the toolbar's search box: `value` is
 * the typed text, `set` commits it after `debounceMs` or when the box loses
 * focus, and `clear` commits an empty search at once.
 *
 * @public
 */
export function injectSearch<TRow>(
  link: TableLink<TRow>,
  options: InjectSearchOptions = {}
) {
  const view = injectLinkedView(link);
  const control = computed(() => searchControlOf(view()));
  const input = createSearchInput(
    computed(() => control().value),
    (term) => control().set(term),
    options.debounceMs ?? SEARCH_DEBOUNCE_MS,
    inject(Injector)
  );
  return {
    ready: field(control, (value) => value.ready),
    value: input.value,
    set: input.setValue,
    clear: () => input.commit(""),
  };
}

/**
 * The linked table's view mode and active row as signals: the declared modes,
 * the mode shown, the active row, and their setters. Not ready until the
 * table composes `views()`.
 *
 * @public
 */
export function injectViews<TRow>(link: TableLink<TRow>) {
  const view = injectLinkedView(link);
  const control = computed(() => viewsControlOf(view()));
  return {
    ready: field(control, (value) => value.ready),
    modes: field(control, (value) => value.modes),
    mode: field(control, (value) => value.mode),
    setMode: (key: string) => control().setMode(key),
    activeRowId: field(control, (value) => value.activeRowId),
    setActiveRow: (id: string | undefined) => control().setActiveRow(id),
  };
}
