/**
 * Carrying a rekey through a table's state.
 *
 * A rekey (`rekeyRow`) gives a row a new id. Everything the table keeps by
 * row id — the selection, pins, open details and tree nodes, edit drafts —
 * has to follow it in the same change, or the selection would quietly lose
 * the row. Each piece of that state registers how it remaps; the binding
 * commits the new data, and every registered piece moves at once.
 */
import type { RowPatchEvent, RowPatchLog } from "../contracts/rows";
import {
  isRekeySummary,
  logForCommit,
  rowPatchLog,
  rowRekeys,
} from "../rows/patch";
import type { RowPinState } from "../rows/rowPinModel";
import type { TableStore } from "./tableStore";

/**
 * How one piece of a table's state follows the rows a patch log rekeyed.
 *
 * @public
 */
export type RowRekeyHandler<TRow = unknown> = (log: RowPatchLog<TRow>) => void;

/** The state of one table that follows its rekeys. */
interface RekeyFollowers {
  readonly handlers: Set<RowRekeyHandler>;
  /**
   * What reads a commit's log and tells the handlers. It is kept here, so a
   * table that keeps nothing by row id never loads it.
   */
  readonly commit: typeof commitToFollowers;
  /** The log last applied, so one commit is not carried twice. */
  applied: WeakRef<RowPatchLog<unknown>> | undefined;
}

const followersOf = /* @__PURE__ */ new WeakMap<TableStore, RekeyFollowers>();

/**
 * Register how one piece of a table's state follows a rekey.
 *
 * @param store - The table's store.
 * @param handler - Remaps the piece of state; runs inside one store change.
 * @returns What unregisters it.
 *
 * @public
 */
export function onRowRekeys<TRow>(
  store: TableStore,
  handler: RowRekeyHandler<TRow>
): () => void {
  let followers = followersOf.get(store);
  if (!followers) {
    followers = {
      handlers: new Set(),
      commit: commitToFollowers,
      applied: undefined,
    };
    followersOf.set(store, followers);
  }
  const { handlers } = followers;
  // The store holds this table's rows; the handler names their type.
  const erased: RowRekeyHandler = (log) => {
    handler(log as RowPatchLog<TRow>);
  };
  handlers.add(erased);
  return () => {
    handlers.delete(erased);
  };
}

/** Whether a log gave a row a new id, or took one away. */
function movesRows(log: RowPatchLog<unknown>): boolean {
  return log.events.some(
    (event) =>
      event.type === "remove" ||
      (event.type === "update" && event.from !== undefined)
  );
}

/**
 * Move every registered piece of a table's state to the ids a patch log
 * gave its rows, in one store change, and tell it which rows the log removed.
 * A log that did neither does nothing.
 *
 * @param store - The table's store.
 * @param log - The log the patches produced.
 *
 * @public
 */
export function rekeyTableRows(
  store: TableStore,
  log: RowPatchLog<unknown>
): void {
  const handlers = followersOf.get(store)?.handlers;
  if (!handlers || handlers.size === 0 || !movesRows(log)) return;
  store.batch(() => {
    for (const handler of handlers) handler(log);
  });
}

function commitToFollowers(
  store: TableStore,
  followers: RekeyFollowers,
  previous: readonly unknown[] | undefined,
  data: readonly unknown[]
): void {
  const log = rowPatchLog(data);
  // A commit may cover several calls. Each table reads the rekeys it missed
  // from its own last snapshot.
  const applicable = log && previous && logForCommit(log, previous);
  if (!log || !applicable) {
    followers.applied = undefined;
    return;
  }
  if (followers.applied?.deref() === log) return;
  rekeyTableRows(store, applicable);
  followers.applied = new WeakRef(log);
}

/**
 * Carry the rekeys of newly committed data through the table's state: when
 * `data` carries a patch log that continues from `previous`, its rekeys move
 * every registered piece of state. When a commit skips patch results,
 * handlers receive the net updates for the rekeyed rows that still exist.
 * Other new arrays change no id.
 *
 * @param store - The table's store.
 * @param previous - The data the table showed before.
 * @param data - The data it shows now.
 *
 * @public
 */
export function commitRowRekeys<TRow>(
  store: TableStore,
  previous: readonly TRow[] | undefined,
  data: readonly TRow[]
): void {
  if (previous === data) return;
  const followers = followersOf.get(store);
  followers?.commit(store, followers, previous, data);
}

/**
 * The ids a function derives, from each rekeyed row's value before the log to
 * its value after it. With the row-id function this is the rekey map; with a
 * separate selection id it moves only the ids the rekey changed. Chained
 * rekeys collapse, a row rekeyed back drops out, and a rekeyed row the log
 * then removed is not listed.
 *
 * @param log - The log the patches produced.
 * @param getId - The id to follow.
 * @returns Old id to new id.
 *
 * @public
 */
function recordMove(
  moved: Map<string, string>,
  before: string,
  after: string
): void {
  if (before === after) moved.delete(before);
  else moved.set(before, after);
}

function followUpdate<TRow>(
  event: Extract<RowPatchEvent<TRow>, { type: "update" }>,
  origin: string | undefined,
  originOf: Map<TRow, string>,
  moved: Map<string, string>,
  getId: (row: TRow) => string
): void {
  // A plain update replaces the row object. A rekeyed row's external id is
  // whatever that row holds once the log has finished with it.
  if (event.from === undefined) {
    if (origin === undefined) return;
    originOf.set(event.next, origin);
    recordMove(moved, origin, getId(event.next));
    return;
  }
  const before = origin ?? getId(event.prev);
  originOf.set(event.next, before);
  recordMove(moved, before, getId(event.next));
}

export function rekeyedIds<TRow>(
  log: RowPatchLog<TRow>,
  getId: (row: TRow) => string
): ReadonlyMap<string, string> {
  const moved = new Map<string, string>();
  const originOf = new Map<TRow, string>();
  const summary = isRekeySummary(log);
  for (const event of log.events) {
    if (event.type === "remove") {
      const origin = originOf.get(event.row);
      if (origin !== undefined) moved.delete(origin);
      continue;
    }
    if (event.type !== "update") continue;
    followUpdate(
      event,
      summary ? undefined : originOf.get(event.prev),
      originOf,
      moved,
      getId
    );
  }
  return moved;
}

/**
 * The rows a patch log rekeyed, as a piece of state keyed by row id applies
 * them: each old id with its new id, and the row now under each new id.
 *
 * @public
 */
export interface RowRekeyMoves<TRow = unknown> {
  /** Old row id to new row id. */
  readonly ids: ReadonlyMap<string, string>;
  /** The row under each new id once the log has run. */
  readonly rows: ReadonlyMap<string, TRow>;
  /** Rows the log took away, by the id each had before it. */
  readonly removed?: ReadonlySet<string>;
}

/** The ids, as they were before the log, of the rows it took away. */
function removedIds(log: RowPatchLog<unknown>): ReadonlySet<string> {
  const removed = new Set<string>();
  const before = new Map<string, string>();
  for (const event of log.events) {
    if (event.type === "remove") {
      removed.add(before.get(event.id) ?? event.id);
    } else if (event.type === "insert") {
      removed.delete(event.id);
    } else if (event.from !== undefined) {
      before.set(event.id, before.get(event.from) ?? event.from);
      before.delete(event.from);
    }
  }
  return removed;
}

/**
 * The rekeys of a patch log as {@link RowRekeyMoves}. Chained rekeys
 * collapse, a row rekeyed back drops out, and a rekeyed row the log then
 * removed is not listed.
 *
 * @param log - The log the patches produced.
 * @returns The moves and the removed rows; empty when the log did neither.
 *
 * @public
 */
export function rowRekeyMoves<TRow>(
  log: RowPatchLog<TRow>
): RowRekeyMoves<TRow> {
  const ids = rowRekeys(log);
  const targets = new Set(ids.values());
  const rows = new Map<string, TRow>();
  const removed = removedIds(log);
  if (targets.size === 0) return { ids, rows, removed };
  for (const event of log.events) {
    if (event.type === "update" && targets.has(event.id)) {
      rows.set(event.id, event.next);
    }
  }
  return { ids, rows, removed };
}

/**
 * State keyed by row id that follows a rekey.
 *
 * @public
 */
export interface RowRekeyable<TRow = unknown> {
  /** Move this state to the new ids, in the change in progress. */
  readonly rekey: (moves: RowRekeyMoves<TRow>) => void;
}

/**
 * Register state keyed by row id with a table's store, so a rekeyed commit
 * moves it.
 *
 * @param store - The table's store.
 * @param target - The state to move.
 * @returns What unregisters it.
 *
 * @public
 */
export function onRowRekeyMoves<TRow>(
  store: TableStore,
  target: RowRekeyable<TRow>
): () => void {
  return onRowRekeys<TRow>(store, (log) => {
    target.rekey(rowRekeyMoves(log));
  });
}

/**
 * An id set with each rekeyed id moved; the same set when none moved.
 *
 * @param ids - The ids.
 * @param moved - Old id to new id.
 * @returns The ids after the rekey.
 *
 * @public
 */
export function rekeyIdSet(
  ids: ReadonlySet<string>,
  moved: ReadonlyMap<string, string>
): ReadonlySet<string> {
  // A log that only removes rows moves no id, whatever number the set holds.
  if (moved.size === 0) return ids;
  if (![...ids].some((id) => moved.has(id))) return ids;
  return new Set([...ids].map((id) => moved.get(id) ?? id));
}

/**
 * An id list with each rekeyed id moved in place; the same list when none
 * moved.
 *
 * @param ids - The ids.
 * @param moved - Old id to new id.
 * @returns The ids after the rekey.
 *
 * @public
 */
export function rekeyIdList(
  ids: readonly string[],
  moved: ReadonlyMap<string, string>
): readonly string[] {
  if (!ids.some((id) => moved.has(id))) return ids;
  return ids.map((id) => moved.get(id) ?? id);
}

/**
 * A map keyed by row id with each rekeyed entry moved to its new key; the
 * same map when none moved.
 *
 * @param map - The map.
 * @param moved - Old id to new id.
 * @returns The map after the rekey.
 *
 * @public
 */
export function rekeyIdMap<T>(
  map: ReadonlyMap<string, T>,
  moved: ReadonlyMap<string, string>
): ReadonlyMap<string, T> {
  if (![...map.keys()].some((id) => moved.has(id))) return map;
  return new Map([...map].map(([id, value]) => [moved.get(id) ?? id, value]));
}

/**
 * A record keyed by row id with each rekeyed entry moved to its new key; the
 * same record when none moved.
 *
 * @param record - The record.
 * @param moved - Old id to new id.
 * @returns The record after the rekey.
 *
 * @public
 */
export function rekeyIdRecord<T>(
  record: Readonly<Record<string, T>>,
  moved: ReadonlyMap<string, string>
): Readonly<Record<string, T>> {
  if (!Object.keys(record).some((id) => moved.has(id))) return record;
  const next: Record<string, T> = {};
  for (const [id, value] of Object.entries(record)) {
    next[moved.get(id) ?? id] = value;
  }
  return next;
}

/**
 * A set of row ids after a rekey: the open details, the expanded tree nodes.
 *
 * @param ids - The row ids.
 * @param log - The log the patches produced.
 * @returns The ids after the rekey; the same set when none moved.
 *
 * @public
 */
export function rekeyRowIdSet(
  ids: ReadonlySet<string>,
  log: RowPatchLog<unknown>
): ReadonlySet<string> {
  return rekeyIdSet(ids, rowRekeys(log));
}

/**
 * The pinned rows after a rekey, each keeping its side and place.
 *
 * @param pins - The pinned row ids.
 * @param log - The log the patches produced.
 * @returns The pins after the rekey; the same pins when none moved.
 *
 * @public
 */
export function rekeyRowPins(
  pins: RowPinState,
  log: RowPatchLog<unknown>
): RowPinState {
  const moved = rowRekeys(log);
  const top = rekeyIdList(pins.top, moved);
  const bottom = rekeyIdList(pins.bottom, moved);
  return top === pins.top && bottom === pins.bottom ? pins : { top, bottom };
}
