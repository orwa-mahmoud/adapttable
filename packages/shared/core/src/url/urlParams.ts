/**
 * The names of the URL parameters a table's state is written under, before
 * the table's namespace. Every reader and writer of a table link names a
 * parameter from here.
 */

/** The 1-based page. */
export const PARAM_PAGE = "page";
export const PARAM_LIMIT = "limit";
export const PARAM_SEARCH = "q";
/** Find-bar query — the in-table walk, not the filter search term. */
export const PARAM_FIND = "find";
/** The sorted column in links that hold one sort: read, never written. */
export const PARAM_SORT_BY = "sortBy";
/** The direction beside {@link PARAM_SORT_BY}: read, never written. */
export const PARAM_SORT_DIR = "sortDir";
/**
 * The sort, first level first: `sort=name:asc,age:desc` (keys
 * percent-encoded). Present and empty, the sort is cleared.
 */
export const PARAM_SORT = "sort";
/** Row grouping keys, comma-separated — outermost first. */
export const PARAM_GROUP_BY = "groupBy";
/** Per-column group aggregate overrides. */
export const PARAM_GROUP_AGGREGATES = "groupAgg";
/** Keys under this prefix flow through as-is into the `extra` bag. */
export const FILTER_PREFIX = "f_";
/**
 * The token that opens a page, in a request to a backend that pages by
 * cursor. The table never keeps one in its own link.
 */
export const PARAM_CURSOR = "cursor";
/** Versioned AND/OR filter tree (`ft=1.{…}`). */
export const PARAM_FILTER_TREE = "ft";
/** Column-layout params (hidden / pinned / order / widths). */
/** Collapsed group keys, comma-separated. */
export const PARAM_GROUP_CLOSED = "groupClosed";
export const PARAM_COL_HIDDEN = "colHide";
export const PARAM_COL_PINNED = "colPin";
export const PARAM_COL_ORDER = "colOrder";
export const PARAM_COL_WIDTHS = "colW";
export const PARAM_COL_NAMES = "colName";
export const PARAM_COL_GROUPS = "colGroupCollapse";
/** Pinned rows: `rowPin=id1:top,id2:bottom`. */
export const PARAM_ROW_PIN = "rowPin";

/** Row density — a display choice, captured by saved views like the rest. */
export const PARAM_DENSITY = "density";

/** The view mode the `views` feature shows; the default mode writes nothing. */
export const PARAM_VIEW = "view";

/** The active row's id in a custom layout; no active row writes nothing. */
export const PARAM_ACTIVE_ROW = "active";

/** The pivot configuration. See `@adapttable/core/pivot`. */
export const PARAM_PIVOT = "pivot";

/** The user-typed formula columns. See `@adapttable/core/formula`. */
export const PARAM_FORMULA = "formula";
