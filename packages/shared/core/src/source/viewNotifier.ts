/**
 * A frontend table's change notice: what the table shows, told to the host's
 * `onViewChange` once per real change.
 */
import type { TableQuery } from "../contracts/query";
import { stableKey } from "../utils/stableKey";
import {
  createQueryEmitter,
  type QueryEmitter,
  type TableQueryListener,
} from "./dataTier";
import type { TableSource } from "./TableSource";

/**
 * One table's change notices.
 *
 * @public
 */
export interface ViewNotifier<TRow> {
  /**
   * Take the view a frame shows. The first one is the mount, which is not a
   * change.
   */
  readonly note: (source: TableSource<TRow>) => void;
  /**
   * Once that frame is on screen: tell the listener when the view changed.
   * Without a listener the view counts as told.
   */
  readonly commit: (listener: TableQueryListener | undefined) => void;
  /** Abort the notice in flight, for when the table goes away. */
  readonly dispose: () => void;
}

/** What the listener receives. */
function noticeOf<TRow>(source: TableSource<TRow>): TableQuery {
  return {
    page: source.page,
    limit: source.limit,
    search: source.search,
    sortBy: source.sortBy,
    sortDir: source.sortDir,
    sortLevels: source.sortLevels ?? [],
    filters: source.extra,
  };
}

/**
 * Create one table's change notices.
 *
 * @public
 */
export function createViewNotifier<TRow>(): ViewNotifier<TRow> {
  let emitter: QueryEmitter | undefined;
  let notice: { query: TableQuery; key: string } | undefined;
  let abortNotice: (() => void) | undefined;
  return {
    note(source) {
      const query = noticeOf(source);
      const key = stableKey(query);
      emitter ??= createQueryEmitter(key);
      notice = { query, key };
    },
    commit(listener) {
      if (!emitter || !notice) return;
      const abort = emitter.emitIfChanged(listener, notice.query, notice.key);
      if (!abort) return;
      abortNotice?.();
      abortNotice = abort;
    },
    dispose() {
      abortNotice?.();
      abortNotice = undefined;
    },
  };
}
