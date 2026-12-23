import type { ExtraFilters, SortDirection } from "../contracts/columns";
import type {
  FacetMap,
  QueryAggregate,
  QueryFilterGroup,
} from "../contracts/query";
import type { TableSourceCapabilities } from "../contracts/source";
import type { TableEngine } from "../engine/createTableEngine";
import type { GroupAggregateOverrides } from "../grouping/groupAggregateOverrides";
import type { GroupAggregateOps } from "../grouping/groupRowLayout";
import type { TableStateMutators } from "../tableStateMutators";
import type { PaginationMode, ResolvedPaginationMode } from "../types";
import type { QueryGroupRow } from "./queryGroups";

/**
 * The uniform contract a table consumes regardless of whether its rows
 * came from an API (`useQuerySource`) or an in-memory array
 * (`useFrontendData`). The table renders without knowing which produced
 * it — every difference between "fetched" and "filtered locally" is
 * captured here.
 *
 * @typeParam TRow - The row item type.
 *
 * @public
 */
export interface TableSource<TRow> extends TableStateMutators {
  /* ── Data ────────────────────────────────────────────────────────── */
  /** The current materialised rows for the active page/slice. */
  readonly rows: readonly TRow[];
  /**
   * Every row matching the active search/filters/sort, unpaginated.
   * Frontend sources set this; server sources typically omit it (only the
   * current page is loaded). CSV `scope: "all"` prefers this when present.
   */
  readonly allFilteredRows?: readonly TRow[];
  /**
   * Rows after search, before extra filters. Facet counts (#281) start
   * here so a checklist can exclude its own filter and still see the
   * other values. Frontend sources set this; server sources omit it.
   */
  readonly allSearchedRows?: readonly TRow[];
  /**
   * Distinct-value counts per filter key. Frontend chrome computes them
   * from `allSearchedRows` with each facet's own filter removed.
   * A server that declared `supports.facets` supplies the same shape
   * from `query.facets`.
   */
  readonly facets?: FacetMap;
  /** Total row count across all pages (server total or full array length). */
  readonly total: number;
  /**
   * Pages the reader can reach, when the source pages without counting its
   * rows: a cursor source with no total. It takes the place of the count
   * `total` would give; leave it out when `total` is known.
   */
  readonly pageCount?: number;
  /**
   * True during the FIRST load only (no load has completed yet). A
   * background refresh never re-raises it — not even one that empties
   * `rows`; watch `isFetching` for those.
   */
  readonly isLoading: boolean;
  /** True whenever a fetch is in flight (initial or background). */
  readonly isFetching: boolean;
  /**
   * True while an APPEND fetch started by `fetchNextPage` is in
   * flight. Always false in paged mode.
   */
  readonly isFetchingNextPage: boolean;
  /**
   * Whether `fetchNextPage` can append more rows. Infinite mode
   * only — always false in paged mode, where navigation is `setPage`.
   */
  readonly hasNextPage: boolean;
  /**
   * Append the next page's rows to those on screen (server fetch or
   * in-memory slice extension). No-op in paged mode, while an append is
   * already in flight, or when the data is exhausted.
   */
  fetchNextPage: () => void;
  /** The most recent error, or `null`. */
  readonly error: Error | null;
  /** Re-run the underlying fetch. No-op for purely in-memory sources. */
  refetch?: () => Promise<unknown> | void;
  /**
   * Framework-neutral engine for frontend tiers. Bindings read revisions and
   * row scopes through `createNeutralTable`; server sources omit this.
   */
  readonly tableEngine?: TableEngine<TRow>;
  /** The resolved pagination mode (after `"auto"` → device resolution). */
  readonly paginationMode: ResolvedPaginationMode;
  /**
   * Take the mode the table drawing this source was given, or `undefined`
   * when it was given none. A table calls it when it mounts and when its
   * `paginationMode` changes. A source that decides its own mode leaves the
   * method out.
   *
   * @param mode - The table's `paginationMode`.
   */
  requestPaginationMode?: (mode: PaginationMode | undefined) => void;

  /* ── State (read) ────────────────────────────────────────────────── */
  /** Current 1-based page. */
  readonly page: number;
  /** Current page size. */
  readonly limit: number;
  /**
   * Page size applied when the URL has no `limit` param (`defaults.limit`,
   * or 25). The rows-per-page list keeps this value after the user picks
   * another size, so a table that starts at 500 can return to 500.
   */
  readonly defaultLimit: number;
  /** Current committed search term. */
  readonly search: string;
  /** Active sort column key, if any. */
  readonly sortBy: string | undefined;
  /** Active sort direction, if any. */
  readonly sortDir: SortDirection | undefined;
  /** The extra-filter bag. */
  readonly extra: ExtraFilters;
  /** Nested AND/OR filter tree, when one is active. */
  readonly filterTree?: QueryFilterGroup;
  /**
   * Active row-grouping keys, outermost first; empty when not grouped.
   * Frontend chrome builds the grouped flat model when set; server sources
   * may echo the URL param but grouping stays dormant without
   * `allFilteredRows`.
   */
  readonly groupBy: readonly string[];
  /**
   * Session choices layered over the developer's group aggregate mapper.
   * An absent key preserves the developer default; `"none"` hides it.
   */
  readonly groupAggregateOverrides?: GroupAggregateOverrides;
  /**
   * What this source can genuinely do — full-dataset access, where grouping
   * can happen, selection across pages, export scope, whether the total is
   * exact. Omit it and the table infers the same answers from the shape
   * below, exactly as it always has.
   */
  readonly capabilities?: TableSourceCapabilities;
  /**
   * Groups the SERVER computed, when it answered `query.groupBy` itself.
   * Present only on a server tier that declared `supports.grouping`; the table
   * then renders these instead of grouping the page it holds, which it could
   * not do correctly anyway with one page of the data.
   */
  readonly groups?: readonly QueryGroupRow<TRow>[];
  /**
   * Which operation each aggregate in those groups was asked for, as of the
   * response now on screen — not one still in flight. `useQuerySource` and
   * `useServerData` publish it from the request they sent; a source that
   * computes its own groups may publish it too, and a source that says
   * nothing leaves the table with the reader's own choices, which is what it
   * knew before.
   */
  readonly groupAggregations?: GroupAggregateOps;
  /**
   * The aggregates the developer asked for originally — `query.aggregates`
   * as they wrote it, before reader overrides and before a response arrived.
   * Restore-defaults and the initial panel read this, never the operations
   * the rows on screen were computed with.
   */
  readonly queryAggregates?: readonly QueryAggregate[];
  /**
   * Operation ids this backend can compute, when it named them. Omit and the
   * five standard functions are assumed on a server that declared
   * `supports.aggregates`.
   */
  readonly aggregateOperations?: readonly string[];
  /**
   * Whether this source will honour `query.aggregates`. A server that
   * groups but does not aggregate must not offer controls that only
   * mutate local state while the request is dropped. Frontend sources
   * omit it — local calculation always runs.
   */
  readonly honorsAggregates?: boolean;

  /* State (write) is the shared {@link TableStateMutators} contract. */
}
