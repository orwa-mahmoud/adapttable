/**
 * Plain snapshots of one table's filter, sort and search, read through a link.
 *
 * Bindings wrap these. They do not keep a second copy of the rules.
 */
import { DEFAULT_LIMIT, pageSizeOptions } from "../constants";
import type {
  ExtraFilters,
  FilterValue,
  SortDirection,
} from "../contracts/columns";
import type { TableRuntimeView } from "../features/tableRuntime";
import {
  clearedFilterExtras,
  type FilterDef,
  filterLabel,
  type FilterOption,
  filterStateKeys,
  RANGE_SUFFIXES,
} from "../filters/filterDefs";
import type { FilterFormSource } from "../filters/filterFormModel";
import { hasActiveHeaderFilter } from "../filters/headerFilterCells";
import { deriveSortByOptions } from "../sort/sortByOptions";
import { singleSort } from "../sort/sortLevels";
import type { SortByOption } from "../types";
import { devWarn } from "../utils/devWarn";
import type { ViewsContribution } from "../views/viewModes";

/**
 * One bound filter, as a host control reads it.
 *
 * @public
 */
export interface FilterControl {
  readonly ready: boolean;
  readonly key: string;
  readonly label: string;
  readonly type: string;
  readonly placeholder: string | undefined;
  readonly options: readonly FilterOption[];
  readonly loadingOptions: boolean;
  readonly value: FilterValue;
  readonly active: boolean;
  readonly set: (value: FilterValue) => void;
  readonly clear: () => void;
  readonly range: FilterRangeControl | undefined;
}

/**
 * The two ends of a date or number range.
 *
 * @public
 */
export interface FilterRangeControl {
  readonly start: FilterValue;
  readonly end: FilterValue;
  readonly setStart: (value: FilterValue) => void;
  readonly setEnd: (value: FilterValue) => void;
}

const EMPTY: FilterControl = {
  ready: false,
  key: "",
  label: "",
  type: "",
  placeholder: undefined,
  options: [],
  loadingOptions: false,
  value: undefined,
  active: false,
  set: () => undefined,
  clear: () => undefined,
  range: undefined,
};

function notMounted(name: string): void {
  devWarn(
    `${name}: the linked table has not mounted — compose link.feature in its features`
  );
}

function rangeKeys(
  def: FilterDef,
  registry: TableRuntimeView["filterRegistry"]
): { start: string; end: string } | undefined {
  if (def.type !== "dateRange" && def.type !== "numberRange") return undefined;
  const suffix = RANGE_SUFFIXES[def.type];
  const keys = filterStateKeys(def, registry);
  const start = keys.find((key) => key === def.key + suffix.start);
  const end = keys.find((key) => key === def.key + suffix.end);
  if (start === undefined || end === undefined) return undefined;
  return { start, end };
}

/**
 * The filter `key` on `view`, or a not-ready control when the table or the
 * key is absent.
 *
 * @public
 */
export function filterControlOf<TRow>(
  view: TableRuntimeView<TRow> | undefined,
  key: string
): FilterControl {
  if (view === undefined) {
    return {
      ...EMPTY,
      key,
      set: () => notMounted("filterControlOf"),
      clear: () => notMounted("filterControlOf"),
    };
  }
  const def = view.filterDefs?.find((candidate) => candidate.key === key);
  if (def === undefined) {
    const declared = (view.filterDefs ?? []).map((candidate) => candidate.key);
    devWarn(
      `filterControlOf: filter "${key}" is not declared. Declared filters: ${declared.join(", ")}`
    );
    return { ...EMPTY, key };
  }
  const registry = view.filterRegistry;
  const query = view.query;
  const extra = query?.extra ?? {};
  const write = (patch: ExtraFilters): void => {
    query?.setExtras?.(patch);
  };
  const bounds = rangeKeys(def, registry);
  const options = Array.isArray(def.options) ? def.options : [];
  return {
    ready: true,
    key: def.key,
    label: filterLabel(def),
    type: def.type,
    placeholder: def.placeholder,
    options,
    loadingOptions: typeof def.options === "function",
    value: extra[def.key],
    active: hasActiveHeaderFilter({
      def,
      source: { extra } as FilterFormSource<TRow>,
      registry,
    }),
    set: (value) => write({ [def.key]: value }),
    clear: () => write(clearedFilterExtras([def], registry)),
    range: bounds
      ? {
          start: extra[bounds.start],
          end: extra[bounds.end],
          setStart: (value) => write({ [bounds.start]: value }),
          setEnd: (value) => write({ [bounds.end]: value }),
        }
      : undefined,
  };
}

/**
 * The table's single-column sort, as a host control reads it.
 *
 * @public
 */
export interface SortControl {
  readonly ready: boolean;
  /** What the toolbar's "Sort by" select offers on a phone. */
  readonly options: readonly SortByOption[];
  readonly value: string | undefined;
  readonly direction: SortDirection | undefined;
  /** Sort by `key`, ascending unless `direction` says otherwise; `undefined` clears. */
  readonly set: (key: string | undefined, direction?: SortDirection) => void;
  readonly toggleDirection: () => void;
  readonly clear: () => void;
}

/**
 * The sort on `view`, or a not-ready control when the table is absent.
 *
 * @public
 */
export function sortControlOf<TRow>(
  view: TableRuntimeView<TRow> | undefined
): SortControl {
  const query = view?.query;
  if (view === undefined || query === undefined) {
    return {
      ready: false,
      options: [],
      value: undefined,
      direction: undefined,
      set: () => notMounted("sortControlOf"),
      toggleDirection: () => notMounted("sortControlOf"),
      clear: () => notMounted("sortControlOf"),
    };
  }
  const sorted = singleSort(query.sortLevels ?? []);
  const value = sorted?.key;
  const direction = sorted?.dir;
  return {
    ready: true,
    options: deriveSortByOptions(view.columns ?? []),
    value,
    direction,
    set: (key, next = "asc") => {
      query.setSortLevels(key === undefined ? [] : [{ key, dir: next }]);
    },
    toggleDirection: () => {
      if (value === undefined) {
        devWarn(
          "sortControlOf: toggleDirection needs an active sort — call set(key) first"
        );
        return;
      }
      query.setSortLevels([
        { key: value, dir: direction === "desc" ? "asc" : "desc" },
      ]);
    },
    clear: () => query.setSortLevels([]),
  };
}

/**
 * The table's committed search, as a host control reads it.
 *
 * @public
 */
export interface SearchControl {
  readonly ready: boolean;
  /** The committed search text. */
  readonly value: string;
  /** Commit `text`, trimmed, at once. Bindings add the debounce. */
  readonly set: (text: string) => void;
  readonly clear: () => void;
}

/**
 * The search on `view`, or a not-ready control when the table is absent.
 *
 * @public
 */
export function searchControlOf<TRow>(
  view: TableRuntimeView<TRow> | undefined
): SearchControl {
  const query = view?.query;
  if (view === undefined || query === undefined) {
    return {
      ready: false,
      value: "",
      set: () => notMounted("searchControlOf"),
      clear: () => notMounted("searchControlOf"),
    };
  }
  return {
    ready: true,
    value: query.search,
    set: (text) => query.setSearch(text.trim()),
    clear: () => query.setSearch(""),
  };
}

/**
 * The table's paging, as a host-drawn pager reads it. Its fields are the
 * props each kit's `PaginationFooter` takes, so the control spreads straight
 * onto the kit's own pager.
 *
 * @public
 */
export interface PaginationControl {
  /** The linked table has mounted. */
  readonly ready: boolean;
  /** The 1-based current page. */
  readonly page: number;
  /** Pages in the matching set; at least 1. */
  readonly totalPages: number;
  /** Rows per page. */
  readonly limit: number;
  /** The table's own page size, kept in the size list after another is picked. */
  readonly defaultLimit: number | undefined;
  /** The page sizes to offer, the current and default ones included. */
  readonly pageSizeOptions: readonly number[];
  /** Rows matching the query, or `undefined` when the source cannot count them. */
  readonly total: number | undefined;
  /** 1-based index of the first row on this page; 0 when nothing matches. */
  readonly fromIndex: number;
  /** 1-based index of the last row on this page. */
  readonly toIndex: number;
  /** Moves to a page, clamped to the known pages. */
  readonly onPageChange: (page: number) => void;
  /** Changes the page size. */
  readonly onLimitChange: (limit: number) => void;
}

/**
 * The paging on `view`, or a not-ready control when the table is absent.
 *
 * @public
 */
export function paginationControlOf<TRow>(
  view: TableRuntimeView<TRow> | undefined
): PaginationControl {
  const query = view?.query;
  if (view === undefined || query === undefined) {
    return {
      ready: false,
      page: 1,
      totalPages: 1,
      limit: DEFAULT_LIMIT,
      defaultLimit: undefined,
      pageSizeOptions: pageSizeOptions([DEFAULT_LIMIT]),
      total: undefined,
      fromIndex: 0,
      toIndex: 0,
      onPageChange: () => notMounted("paginationControlOf"),
      onLimitChange: () => notMounted("paginationControlOf"),
    };
  }
  const { limit, total } = query;
  // The last page to go to; `undefined` for a table that knows neither.
  const lastPage =
    query.pageCount ??
    (total === undefined
      ? undefined
      : Math.max(Math.ceil(total / Math.max(limit, 1)), 1));
  const totalPages = Math.max(lastPage ?? query.page, 1);
  const page = Math.min(Math.max(query.page, 1), totalPages);
  const first = (page - 1) * limit;
  const counted = total ?? first + view.rows.length;
  return {
    ready: true,
    page,
    totalPages,
    limit,
    defaultLimit: query.defaultLimit,
    pageSizeOptions: pageSizeOptions(
      query.defaultLimit === undefined ? [limit] : [limit, query.defaultLimit]
    ),
    total,
    fromIndex: counted === 0 ? 0 : first + 1,
    toIndex: Math.min(first + limit, counted),
    onPageChange: (next) => {
      const wanted = Math.max(Math.trunc(next), 1);
      query.setPage(
        lastPage === undefined ? wanted : Math.min(wanted, totalPages)
      );
    },
    onLimitChange: (next) => query.setLimit(next),
  };
}

/**
 * The table's view mode and active row, as a host control reads them.
 *
 * @public
 */
export interface ViewsControl extends ViewsContribution {
  /** The linked table has mounted and composes `views`. */
  readonly ready: boolean;
}

/**
 * The view mode and the active row on `view`, or a not-ready control when the
 * table is absent or does not compose `views`.
 *
 * @public
 */
export function viewsControlOf<TRow>(
  view: TableRuntimeView<TRow> | undefined
): ViewsControl {
  const views = view?.views;
  if (views === undefined) {
    const warn = (): void => {
      if (view === undefined) notMounted("viewsControlOf");
      else
        devWarn(
          "viewsControlOf: the linked table does not compose views() — add it to its features"
        );
    };
    return {
      ready: false,
      modes: [],
      mode: "",
      setMode: warn,
      activeRowId: undefined,
      setActiveRow: warn,
    };
  }
  return {
    ready: true,
    modes: views.modes,
    mode: views.mode,
    activeRowId: views.activeRowId,
    setActiveRow: views.setActiveRow,
    setMode: (key) => {
      if (!views.modes.some((mode) => mode.key === key)) {
        devWarn(
          `viewsControlOf: mode "${key}" is not declared. Declared modes: ${views.modes.map((mode) => mode.key).join(", ")}`
        );
        return;
      }
      views.setMode(key);
    },
  };
}
