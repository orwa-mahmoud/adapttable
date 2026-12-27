/**
 * The server tier: a table whose host fetches one page at a time, told what
 * to fetch by one consolidated query per real change.
 *
 * A binding holds one {@link ServerSource} per table and hands it the host's
 * last answer and the view state on every update. The source keeps the rules
 * every binding shares — building and keying the query, sending it once per
 * change and aborting the one it supersedes, `isLoading` for the first load
 * only, clamping a page past the end, the cursor trail that makes "back"
 * possible, appending infinite pages instead of replacing them, and which
 * aggregate operations the rows on screen were computed with — so a binding
 * adds only its own reactivity and the moment it commits.
 */

import type { ColumnMetadata, ExtraFilters } from "../contracts/columns";
import type {
  QueryAggregate,
  QueryFilterGroup,
  QuerySupport,
  SortLevel,
  TableQuery,
} from "../contracts/query";
import {
  type GroupAggregateOverrides,
  queryAggregateOps,
} from "../grouping/groupAggregateOverrides";
import type { GroupAggregateOps } from "../grouping/groupRowLayout";
import type { ResolvedPaginationMode } from "../types";
import { devWarn } from "../utils/devWarn";
import {
  createQuerySender,
  type QuerySender,
  type TableQueryListener,
} from "./dataTier";
import { createResponseAggregateOps } from "./responseAggregateOps";
import {
  appendBaseKey,
  appendedRows,
  canRequestCursorPage,
  clampedPage,
  createFirstLoadLatch,
  cursorHasMore,
  type CursorTrail,
  cursorTrailKey,
  effectiveQueryAggregates,
  EMPTY_CURSOR_TRAIL,
  type FirstLoadLatch,
  isEarlierAnswer,
  isLostPage,
  reachablePages,
  type RecordedAnswer,
  serverQuery,
  staleAppendStash,
  trackAppend,
  type TrackedAppend,
  trailWith,
} from "./serverRequest";
import { createSourceSignal } from "./sourceState";

/**
 * The host's last answer and its request settings, as of one update.
 *
 * @public
 */
export interface ServerSourceConfig<TRow> {
  /** The current page of rows, exactly as the server returned them. */
  readonly rows: readonly TRow[];
  /** Total row count across all pages. */
  readonly total: number;
  /**
   * The token for the page after the one on screen, or `null` when that was
   * the last page. Read only when `supports.cursor` is declared.
   */
  readonly nextCursor?: string | null;
  /** Whether a request is in flight. */
  readonly loading?: boolean;
  /** The failure from the last request, if any. */
  readonly error?: unknown;
  /** `"paged"` shows one page; `"infinite"` appends each next page. */
  readonly paginationMode: ResolvedPaginationMode;
  /** What the endpoint can answer beyond the baseline query. */
  readonly supports?: QuerySupport;
  /** Aggregate requests to send when the endpoint supports them. */
  readonly aggregates?: readonly QueryAggregate[];
  /** Columns, to refuse a disallowed aggregate request before it is sent. */
  readonly columns?: readonly ColumnMetadata<TRow>[];
  /** The key of the query these rows answer, when the host echoes it. */
  readonly responseKey?: string;
  /** Tree nodes the reader has open, sent with `supports.tree`. */
  readonly expandedIds?: readonly string[];
  /** Filter keys to count distinct values for, sent with `supports.facets`. */
  readonly facetKeys?: readonly string[];
  /** Called with each new query; the one it supersedes is aborted. */
  readonly onQueryChange?: TableQueryListener;
}

/**
 * The view state a server source requests, as the view-state store holds it,
 * and the store's page setter the source clamps and pages through.
 *
 * @public
 */
export interface ServerSourceViewState {
  /** Requested 1-based page. */
  readonly page: number;
  /** Rows per page. */
  readonly limit: number;
  /** Committed search term. */
  readonly search: string;
  /** The columns the rows are sorted by, first level first; empty when unsorted. */
  readonly sortLevels: readonly SortLevel[];
  /** Active row-grouping keys, outermost first; empty when not grouped. */
  readonly groupBy: readonly string[];
  /** The reader's aggregate overrides per column. */
  readonly groupAggregateOverrides: GroupAggregateOverrides;
  /** The extra-filter bag. */
  readonly extra: ExtraFilters;
  /** Nested AND/OR filter tree, if any. */
  readonly filterTree: QueryFilterGroup | undefined;
  /** Move the view-state store to a page. */
  readonly setPage: (page: number) => void;
}

/**
 * What a server source shows for one update.
 *
 * @public
 */
export interface ServerSourceFrame<TRow> {
  /** The query this view asks for. */
  readonly query: TableQuery;
  /** The query's value key, as sent to `onQueryChange`. */
  readonly queryKey: string;
  /** The rows to show: the host's page, or every page so far when appending. */
  readonly rows: readonly TRow[];
  /** Pages the reader can reach in a cursor source: those with a token. */
  readonly pageCount?: number;
  /** Whether this is the first load — fetching with nothing shown yet. */
  readonly isLoading: boolean;
  /** Whether an appended page is on its way. */
  readonly isFetchingNextPage: boolean;
  /** Whether an infinite list has a page after the one shown. */
  readonly hasNextPage: boolean;
  /** Which operation produced each column's aggregate on screen, if known. */
  readonly groupAggregations: GroupAggregateOps | undefined;
}

/**
 * One table's server tier.
 *
 * @public
 */
export interface ServerSource<TRow> {
  /**
   * Read what the table shows for the host's answer and the view. Pure apart
   * from remembering the inputs: nothing is sent until
   * `ServerSource.commit`.
   */
  readonly update: (
    config: ServerSourceConfig<TRow>,
    view: ServerSourceViewState
  ) => ServerSourceFrame<TRow>;
  /**
   * Act on the last update once it is on screen: send the query when it
   * changed, latch the first load, clamp a page past the end, record the
   * cursor the host returned, drop a stale append, and settle the aggregate
   * operations. Safe to call after every render.
   */
  readonly commit: () => void;
  /** Go to a page, ignoring one a cursor trail cannot reach. */
  readonly setPage: (page: number) => void;
  /** Append the next page in infinite mode. */
  readonly fetchNextPage: () => void;
  /** Send the current query again. */
  readonly refetch: () => void;
  /**
   * Be told when the source's own state moved — an append, the cursor trail,
   * a refetch, the aggregate operations — so the binding updates again.
   */
  readonly subscribe: (listener: () => void) => () => void;
  /** Moves each time subscribers are told, for a snapshot-based binding. */
  readonly revision: () => number;
  /**
   * Abort the request in flight and forget what was sent, so a later commit
   * sends it again. For when the table goes away.
   */
  readonly dispose: () => void;
}

/** What one update derived, kept for the commit and the event handlers. */
interface Latest<TRow> {
  readonly config: ServerSourceConfig<TRow>;
  readonly view: ServerSourceViewState;
  readonly frame: ServerSourceFrame<TRow>;
  readonly requested: GroupAggregateOps | undefined;
  readonly baseKey: string;
  readonly trailKey: string;
  readonly cursorMode: boolean;
  readonly loading: boolean;
  /** The append this page belongs to, with the answer taken in. */
  readonly append: TrackedAppend<TRow> | null;
}

/**
 * What a server tier hands its engine when the engine arrives after the table
 * mounted: the sender that may already have sent the first query, and the
 * first-load latch that has been watching the host.
 *
 * @internal
 */
export interface ServerSourceHandoff {
  readonly sender: QuerySender;
  readonly firstLoad: FirstLoadLatch;
  /** Refetches already asked for, so the next one is a new request. */
  readonly generation: number;
}

/** Whether the pages to go to are those with a token, whatever the total. */
const countsByTrail = <TRow>({
  supports,
  paginationMode,
}: ServerSourceConfig<TRow>): boolean =>
  supports?.cursor === true && paginationMode === "paged";

/**
 * Create one table's server tier.
 *
 * @returns The source; call `ServerSource.update` before the rest.
 *
 * @public
 */
export function createServerSource<TRow>(): ServerSource<TRow> {
  return createServerSourceWith<TRow>({
    sender: createQuerySender(),
    firstLoad: createFirstLoadLatch(),
    generation: 0,
  });
}

/**
 * Create one table's server tier over the sender and latch it continues.
 *
 * @internal
 */
export function createServerSourceWith<TRow>(
  handoff: ServerSourceHandoff
): ServerSource<TRow> {
  const signal = createSourceSignal();
  const { notify } = signal;

  const { sender, firstLoad } = handoff;
  const aggregateOps = createResponseAggregateOps();

  let cursors: CursorTrail = EMPTY_CURSOR_TRAIL;
  let stash: TrackedAppend<TRow> | null = null;
  let generation = handoff.generation;
  let cursorBase: string | undefined;
  let latest: Latest<TRow> | undefined;

  /** The answer whose token the last commit put on the trail. */
  let recorded: RecordedAnswer | undefined;

  /** The host's total as last committed, and whether it counted the query. */
  let counted:
    | {
        readonly trailKey: string;
        readonly rows: readonly TRow[];
        readonly total: number;
        readonly current: boolean;
      }
    | undefined;

  function update(
    config: ServerSourceConfig<TRow>,
    view: ServerSourceViewState
  ): ServerSourceFrame<TRow> {
    const { rows, total, supports } = config;
    const loading = config.loading ?? false;
    const { page, limit, extra } = view;
    const paged = config.paginationMode === "paged";

    const aggregates = effectiveQueryAggregates(
      config.aggregates,
      view.groupAggregateOverrides,
      config.columns,
      supports
    );
    // Cursor mode keeps the trail of every token the server has handed out —
    // what lets the user page back through what they have already seen.
    const cursorMode = supports?.cursor === true;
    const { query, queryKey } = serverQuery({
      view,
      supports,
      expandedIds: config.expandedIds,
      facetKeys: config.facetKeys,
      aggregates,
      cursor: cursorMode ? cursors[page - 1] : undefined,
    });

    const requested = queryAggregateOps(aggregates);
    aggregateOps.remember(queryKey, requested);

    // Infinite-append accumulation: `fetchNextPage` stashes the rows already
    // on screen (plus the host's CURRENT rows array) and advances the page;
    // the stashed rows alone stay on screen until the host hands back a NEW
    // rows array for the advanced page, which is then appended. A page that
    // fails leaves them on screen, to be asked for again. Any base-query
    // change or a direct page jump falls back to replacement.
    const keyed = { ...view, filters: extra };
    const baseKey = appendBaseKey(keyed);
    const trailKey = cursorTrailKey(keyed);
    cursorBase ??= trailKey;
    const append =
      stash?.key === baseKey && stash.page === page
        ? trackAppend(stash, { rows, loading, failed: config.error != null })
        : null;
    const trail = cursorMode
      ? trailWith(cursors, newAnswer(config, page, trailKey, append))
      : cursors;

    // Offset mode knows the end from the count; cursor mode only knows there
    // is more because the server said so by returning another token.
    const moreToLoad = cursorMode
      ? cursorHasMore(trail, page)
      : page * limit < total;

    const frame: ServerSourceFrame<TRow> = {
      query,
      queryKey,
      rows: appendedRows(append, baseKey, page, rows).rows,
      pageCount: countsByTrail(config)
        ? reachablePages(trail, page, rows.length)
        : undefined,
      isLoading: firstLoad.isLoading(loading, rows.length > 0),
      isFetchingNextPage: append?.phase === "asked",
      hasNextPage: !paged && (moreToLoad || append?.phase === "failed"),
      groupAggregations: aggregateOps.current(),
    };
    latest = {
      config,
      view,
      frame,
      requested,
      baseKey,
      trailKey,
      cursorMode,
      loading,
      append,
    };
    return frame;
  }

  /** One request per real change; the one it supersedes is aborted. */
  function send({ config, frame }: Latest<TRow>): void {
    sender.send(config.onQueryChange, frame.query, frame.queryKey, generation);
  }

  /**
   * The answer on screen when it is a new one: settled, for the query now
   * asked, and not the page before, still shown by a host that reports no
   * `loading` or whose request failed. A page with no token was answered with the first one, so its
   * answer counts once the table is back there.
   */
  function newAnswer(
    config: ServerSourceConfig<TRow>,
    page: number,
    trailKey: string,
    append: TrackedAppend<TRow> | null
  ): RecordedAnswer | undefined {
    if (config.loading || cursorBase !== trailKey) return undefined;
    if (append && append.phase !== "landed") return undefined;
    if (countsByTrail(config) && isLostPage(cursors, page)) return undefined;
    const token = config.nextCursor ?? null;
    const answer = { answer: config.rows, token, page, trailKey };
    return isEarlierAnswer(recorded, answer) ? undefined : answer;
  }

  /**
   * Whether the host's total counts the query now asked. After a new search,
   * filter or sort it still counts the one before, until the host reports the
   * request or hands over another answer: limiting the page by it would send a
   * reader who goes back to page 3 of a longer list to page 1.
   */
  function countIsCurrent({
    config: { rows, total, loading },
    trailKey,
  }: Latest<TRow>): boolean {
    const moved = counted !== undefined && counted.trailKey !== trailKey;
    const answered =
      loading === true || counted?.rows !== rows || counted.total !== total;
    const current = answered || (!moved && counted?.current === true);
    counted = { trailKey, rows, total, current };
    return current;
  }

  /**
   * Put the answer on screen on the trail: "next" sends the token it handed
   * over, and "back" retraces it. A commit does it, and so does a page move,
   * which can arrive before the first commit when it waited for this source.
   */
  function keepAnswer(shown: Latest<TRow>) {
    const { config, view, cursorMode, trailKey, append } = shown;
    const answer = cursorMode && newAnswer(config, view.page, trailKey, append);
    if (!answer) return;
    cursors = trailWith(cursors, answer);
    recorded = answer;
  }

  /**
   * Ask for the current query again. Re-sending the query IS this tier's
   * fetch mechanism — the host runs the request. Without a handler there is
   * nothing to re-run.
   */
  function resend(caller: string): void {
    if (!latest?.config.onQueryChange) {
      devWarn(
        `${caller}() has nothing to re-run without an \`onQueryChange\` handler.`
      );
      return;
    }
    if (stash?.phase === "failed") stash = { ...stash, phase: "asked" };
    generation += 1;
    notify();
  }

  function commit(): void {
    if (!latest) return;
    const { config, view, frame, requested, baseKey, trailKey } = latest;
    const { cursorMode, loading } = latest;
    const failed = config.error != null;
    const rowsPresent = config.rows.length > 0;

    let changed = aggregateOps.settle({
      requestKey: frame.queryKey,
      requested,
      responseKey: config.responseKey,
      hasData: rowsPresent,
      fetching: loading,
      failed,
    });
    send(latest);
    firstLoad.observe(loading, rowsPresent);
    // Clamp an out-of-range page (a hand-edited or stale shared link) once
    // the total is known and nothing is in flight, so `?page=999` heals to
    // the last real page. Cursor mode goes by its trail, which gates the pages
    // a reader reaches, and by the count only once a page has lost its rows.
    const countKnown = countIsCurrent(latest);
    const trailHolds = cursorMode && (rowsPresent || failed);
    const lastPage =
      trailHolds || loading || !countKnown
        ? undefined
        : clampedPage(view.page, view.limit, config.total);
    if (lastPage !== undefined) view.setPage(lastPage);
    if (frame.pageCount !== undefined && isLostPage(cursors, view.page)) {
      view.setPage(1);
    }
    keepAnswer(latest);
    if (latest.append) stash = latest.append;
    // A stash for a superseded base query can never apply.
    if (staleAppendStash(stash, baseKey, false)) {
      stash = null;
      changed = true;
    }
    // A new sort, filter, search, grouping or page size makes every token the
    // server issued meaningless. Drop the trail and start again from page 1.
    if (cursorMode && cursorBase !== trailKey) {
      // The answer on screen belongs to the query before; none of its tokens
      // opens a page of this one.
      const token = config.nextCursor ?? null;
      if (recorded?.answer !== config.rows || recorded.token !== token) {
        recorded = {
          answer: config.rows,
          token,
          page: view.page,
          trailKey: cursorBase ?? "",
        };
      }
      cursorBase = trailKey;
      cursors = EMPTY_CURSOR_TRAIL;
      changed = true;
      view.setPage(1);
    }
    if (changed) notify();
  }

  return {
    update,
    commit,
    setPage(next) {
      if (!latest) return;
      const { view, cursorMode } = latest;
      keepAnswer(latest);
      // Without a token a page cannot be requested at all, so a pager click
      // beyond the trail is ignored rather than silently re-serving page 1.
      if (cursorMode && !canRequestCursorPage(cursors, next)) return;
      view.setPage(next);
    },
    fetchNextPage() {
      if (!latest) return;
      const { config, view, frame, baseKey, loading } = latest;
      if (
        config.paginationMode === "paged" ||
        loading ||
        frame.isFetchingNextPage ||
        !frame.hasNextPage
      ) {
        return;
      }
      if (latest.append?.phase === "failed") {
        resend("fetchNextPage");
        return;
      }
      keepAnswer(latest);
      stash = {
        key: baseKey,
        page: view.page + 1,
        rows: frame.rows,
        prevProp: config.rows,
        phase: "asked",
      };
      notify();
      view.setPage(view.page + 1);
    },
    refetch() {
      resend("refetch");
    },
    subscribe: signal.subscribe,
    revision: signal.revision,
    dispose: sender.dispose,
  };
}
