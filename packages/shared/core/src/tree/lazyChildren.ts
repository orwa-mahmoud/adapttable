/**
 * Children fetched when a tree node is opened.
 *
 * A tree of any size cannot arrive whole: an org chart of ten thousand people
 * is one request per branch the reader actually opens. What that costs the host
 * is one callback; what it costs the reader is a spinner on the node they
 * clicked — never a table-wide loading state, because the rest of the tree is
 * still perfectly readable while one branch fills.
 *
 * The set of loading ids lives here rather than in the host's state so the
 * chevron can show it without the host wiring anything: opening a node with
 * unfetched children marks it, and it clears when the rows arrive or the fetch
 * rejects. A node whose fetch failed is reported through `onLoadFailed` and
 * stays clickable, so the reader's retry is the same gesture as the first
 * attempt.
 */

/**
 * What a lazy-children controller reads.
 *
 * @public
 */
export interface LazyChildrenOptions<TRow> {
  /**
   * Fetch a node's children. Resolve once they are in the data the table
   * reads — the table re-walks the tree from the rows it is given, so it needs
   * nothing back.
   */
  onLoadChildren?: (row: TRow) => void | Promise<void>;
  /** Whether a row's children are already in hand. */
  hasLoadedChildren: (row: TRow) => boolean;
  /** Row identity. */
  getRowId: (row: TRow) => string;
  /**
   * Called when a node's fetch rejects, after it is recorded in `failedIds`.
   * The tree closes the node here, so the next click opens it and fetches
   * again.
   */
  onLoadFailed?: (row: TRow, id: string) => void;
}

/**
 * Which nodes are fetching, and which last failed.
 *
 * @public
 */
export interface LazyChildrenSnapshot {
  /** Nodes being fetched right now — what the chevron shows a spinner for. */
  readonly loadingIds: ReadonlySet<string>;
  /** Ids whose last fetch rejected, so a caller can offer a retry. */
  readonly failedIds: ReadonlySet<string>;
}

/**
 * The lazy-children controller.
 *
 * @public
 */
export interface LazyChildrenController<TRow> {
  /** The current state. A new object whenever either set changes. */
  readonly getSnapshot: () => LazyChildrenSnapshot;
  /** Listen for state changes. Returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Replace the configuration — a binding calls this on every render. */
  readonly configure: (options: LazyChildrenOptions<TRow>) => void;
  /**
   * Mark the tree mounted. Returns the teardown, after which a fetch that
   * settles changes nothing.
   */
  readonly connect: () => () => void;
  /**
   * Call before opening a node: fetches its children when they are missing.
   * Expansion is not blocked on the fetch, so the row opens immediately and
   * fills when the rows arrive. A node already asked for is not asked again
   * until its fetch fails, or a refresh gives its row without the children.
   */
  readonly loadIfNeeded: (row: TRow) => void;
}

const EMPTY: ReadonlySet<string> = /* @__PURE__ */ new Set();

/** The names of a row's fields that hold a list, or only an empty one. */
function listFields(row: unknown, empty: boolean): string[] {
  if (typeof row !== "object" || row === null) return [];
  return Object.entries(row).flatMap(([key, value]: [string, unknown]) =>
    Array.isArray(value) && (!empty || value.length === 0) ? [key] : []
  );
}

/**
 * Whether `row` holds an empty list the row asked for did not: a load that
 * found no children, written into the row by the host.
 */
function gainedEmptyList(asked: unknown, row: unknown): boolean {
  const before = new Set(listFields(asked, false));
  return listFields(row, true).some((key) => !before.has(key));
}

/**
 * Create the lazy-children controller; inert while no `onLoadChildren` is
 * configured.
 *
 * @typeParam TRow - The row type.
 * @param initial - The first configuration.
 * @returns The controller.
 *
 * @public
 */
export function createLazyChildrenController<TRow>(
  initial: LazyChildrenOptions<TRow>
): LazyChildrenController<TRow> {
  let options = initial;
  let snapshot: LazyChildrenSnapshot = { loadingIds: EMPTY, failedIds: EMPTY };
  // Each node asked for, with its row at that time, so a second click while a
  // fetch is in flight — or after one that returned nothing — does not ask
  // again, and one after the data was refreshed does.
  const asked = new Map<string, TRow>();
  let alive = true;
  let generation = 0;
  const listeners = new Set<() => void>();

  const commit = (next: LazyChildrenSnapshot): void => {
    snapshot = next;
    // Subscription changes during a publication apply to the next publication.
    const pendingListeners = [...listeners];
    for (const listener of pendingListeners) listener();
  };
  const without = (set: ReadonlySet<string>, id: string): Set<string> => {
    const next = new Set(set);
    next.delete(id);
    return next;
  };

  const settle = (
    row: TRow,
    id: string,
    failed: boolean,
    owner: number
  ): void => {
    if (!alive || owner !== generation) return;
    if (!failed) {
      commit({ ...snapshot, loadingIds: without(snapshot.loadingIds, id) });
      return;
    }
    asked.delete(id);
    commit({
      loadingIds: without(snapshot.loadingIds, id),
      failedIds: new Set(snapshot.failedIds).add(id),
    });
    options.onLoadFailed?.(row, id);
  };

  const loadIfNeeded = (row: TRow): void => {
    const { onLoadChildren, hasLoadedChildren, getRowId } = options;
    if (!alive || !onLoadChildren) return;
    const owner = generation;
    const id = getRowId(row);
    if (snapshot.loadingIds.has(id)) return;
    if (hasLoadedChildren(row)) {
      asked.delete(id);
      return;
    }
    const before = asked.get(id);
    if (
      before !== undefined &&
      (before === row || gainedEmptyList(before, row))
    ) {
      return;
    }
    asked.set(id, row);
    commit({
      loadingIds: new Set(snapshot.loadingIds).add(id),
      failedIds: snapshot.failedIds.has(id)
        ? without(snapshot.failedIds, id)
        : snapshot.failedIds,
    });
    // A synchronous handler that throws must settle the node too, or the
    // spinner outlives the attempt.
    try {
      void Promise.resolve(onLoadChildren(row)).then(
        () => {
          settle(row, id, false, owner);
        },
        () => {
          settle(row, id, true, owner);
        }
      );
    } catch {
      settle(row, id, true, owner);
    }
  };

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    configure: (next) => {
      options = next;
    },
    connect: () => {
      if (!alive && snapshot.loadingIds.size > 0) {
        // Abandoned loads cannot settle in this lifetime. Let a reopened
        // node retry instead of keeping a spinner and its fetch-once marker.
        for (const id of snapshot.loadingIds) asked.delete(id);
        commit({ ...snapshot, loadingIds: EMPTY });
      }
      alive = true;
      const owner = generation;
      return () => {
        if (owner !== generation) return;
        alive = false;
        generation += 1;
      };
    },
    loadIfNeeded,
  };
}
