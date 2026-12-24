/**
 * The editing transaction: the open cell and its draft, and the save that
 * follows a commit.
 *
 * A newer save of the same cell supersedes an older one. A late answer is
 * ignored, including a success, so it cannot clear the save the cell is in now.
 */
import { runBeforeLayoutChange } from "../layout/layoutChange";
import type { RowRekeyMoves } from "../state/rowRekeys";
import type { TableStore } from "../state/tableStore";
import { isComposingKey } from "../utils/composingKey";
import { devWarn } from "../utils/devWarn";
import {
  type CellEditCommit,
  type CellEditTarget,
  type EditableColumnLike,
  stepEditableCell,
} from "./cellEditing";
import {
  cellIdentity,
  cellIdentityParts,
  cellKeysByRow,
  cellKeysOfRows,
  rekeyCellMap,
  rekeyCellSet,
} from "./cellIdentity";
import type { EditEvent, EditEventHandler } from "./editContracts";
import { preserveEditorFocusOnLayoutChange } from "./layoutFocus";
import { isThenable, stateCell } from "./storePlumbing";

/* ── Observers ─────────────────────────────────────────────────────── */

/**
 * Call an observer without letting it own the outcome. A throw is reported
 * and swallowed: the commit already happened, or the cancel already did, and
 * a side-effect that blows up must not rewind it.
 *
 * @public
 */
export function observeEdit<TRow>(
  handler: EditEventHandler<TRow> | undefined,
  event: EditEvent<TRow>
): void {
  if (!handler) return;
  try {
    handler(event);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    devWarn(
      `an onEdit* handler threw (${detail}) — the table ignored it so the commit could finish`
    );
  }
}

/* ── The active cell and its draft ─────────────────────────────────── */

/**
 * What a key press inside an open editor did.
 *
 * @public
 */
export type CellEditKeyAction = "commit" | "cancel" | "commit-advance";

/**
 * What Tab needs to find the next editable cell.
 *
 * @public
 */
export interface CellEditNavigation {
  /** The rows in view, in order. */
  rows: readonly unknown[];
  /** The columns in view, in order. */
  columns: readonly EditableColumnLike[];
  /** A row's id. */
  rowKey: (row: unknown) => string;
}

/**
 * The outcome of a key press inside an open editor.
 *
 * @public
 */
export interface CellEditKeyOutcome {
  /** What the key did. */
  action: CellEditKeyAction;
  /** The draft committed, if the key committed one. */
  commit: CellEditCommit | null;
  /** The cell to open next, after Tab. */
  advanceTarget: CellEditTarget | null;
}

/**
 * The open editor, if any, and what it holds.
 *
 * @public
 */
export interface CellEditSnapshot {
  /** The cell being edited, or `null`. */
  readonly active: CellEditTarget | null;
  /** The text in the open editor. */
  readonly draft: string;
}

/**
 * Observers of the cell editor's lifecycle.
 *
 * @public
 */
export interface CellEditSessionOptions<TRow = unknown> {
  /** An editor opened. */
  readonly onEditStart?: EditEventHandler<TRow>;
  /** The reader threw a draft away. */
  readonly onEditCancel?: EditEventHandler<TRow>;
}

/**
 * The active cell and its draft.
 *
 * @public
 */
export interface CellEditSession<TRow = unknown> {
  /** The open editor. */
  readonly getSnapshot: () => CellEditSnapshot;
  /** Listen for changes. Returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Replace the lifecycle observers. */
  readonly configure: (options: CellEditSessionOptions<TRow>) => void;
  /** Open a cell. Opening another cancels the open one. */
  readonly begin: (
    rowId: string,
    columnKey: string,
    initialValue: string,
    row?: unknown
  ) => void;
  /** Change the draft. */
  readonly setDraft: (value: string) => void;
  /** Close the editor and hand back its draft. */
  readonly commit: () => CellEditCommit | null;
  /** Throw the draft away, telling `onEditCancel`. */
  readonly cancel: () => void;
  /** Close the editor without an event — a successful commit's close. */
  readonly close: () => void;
  /** Close the editor when its row left the data. */
  readonly discardIfRowMissing: (
    rows: readonly unknown[],
    rowKey: (row: unknown) => string
  ) => void;
  /** Move the open editor to its row's new id when a rekey moved it. */
  readonly rekey: (moves: RowRekeyMoves<TRow>) => void;
  /** The row the editor opened against, or its latest accepted version. */
  readonly openedRow: () => unknown;
  /** Keep the draft over a live update, adopting the incoming row. */
  readonly keepLive: (row: unknown) => void;
  /** Take a live update's value into the draft. */
  readonly takeLive: (row: unknown, value: string) => void;
  /** Handle Escape, Enter and Tab inside the editor. */
  readonly handleKeyDown: (
    event: { key: string; preventDefault: () => void; shiftKey?: boolean },
    navigation?: CellEditNavigation
  ) => CellEditKeyOutcome | null;
}

const NO_EDIT: CellEditSnapshot = { active: null, draft: "" };

/**
 * Whether a cell is the one being edited.
 *
 * @public
 */
export function isCellEditActive(
  snapshot: CellEditSnapshot,
  rowId: string,
  columnKey: string
): boolean {
  return (
    snapshot.active?.rowId === rowId && snapshot.active.columnKey === columnKey
  );
}

/**
 * Create the cell edit session.
 *
 * @public
 */
export function createCellEditSession<TRow = unknown>(
  options: CellEditSessionOptions<TRow> = {},
  within: { readonly store?: TableStore } = {}
): CellEditSession<TRow> {
  // An editor this table opens keeps its focus across a responsive relayout.
  runBeforeLayoutChange(preserveEditorFocusOnLayoutChange);
  let observers = options;
  const state = stateCell("cell-edit", NO_EDIT, within.store);
  let opened: {
    rowId: string;
    columnKey: string;
    initial: string;
    row: TRow | undefined;
  } | null = null;

  const write = (next: CellEditSnapshot): void => {
    if (
      next.active === state.get().active &&
      next.draft === state.get().draft
    ) {
      return;
    }
    state.set(next);
  };

  const fireCancel = (): void => {
    if (!opened?.row) return;
    observeEdit(observers.onEditCancel, {
      row: opened.row,
      rowId: opened.rowId,
      columnKey: opened.columnKey,
      value: state.get().draft,
      previousValue: opened.initial,
      unit: "cell",
    });
  };

  const clear = (): void => {
    opened = null;
    write(NO_EDIT);
  };

  const commit = (): CellEditCommit | null => {
    const { active, draft } = state.get();
    if (!active) return null;
    clear();
    return { rowId: active.rowId, columnKey: active.columnKey, draft };
  };

  const cancel = (): void => {
    fireCancel();
    clear();
  };

  return {
    getSnapshot: state.get,
    subscribe: state.subscribe,
    configure(next) {
      observers = next;
    },
    begin(rowId, columnKey, initialValue, row) {
      if (isCellEditActive(state.get(), rowId, columnKey)) return;
      if (state.get().active) fireCancel();
      const typed = row as TRow | undefined;
      opened = { rowId, columnKey, initial: initialValue, row: typed };
      write({ active: { rowId, columnKey }, draft: initialValue });
      if (typed !== undefined) {
        observeEdit(observers.onEditStart, {
          row: typed,
          rowId,
          columnKey,
          value: initialValue,
          previousValue: initialValue,
          unit: "cell",
        });
      }
    },
    setDraft(value) {
      write({ active: state.get().active, draft: value });
    },
    commit,
    cancel,
    close: clear,
    discardIfRowMissing(rows, rowKey) {
      const { active } = state.get();
      if (!active) return;
      if (rows.some((row) => rowKey(row) === active.rowId)) return;
      cancel();
    },
    rekey(moves) {
      const { active, draft } = state.get();
      if (!active) return;
      const id = moves.ids.get(active.rowId);
      if (id === undefined) return;
      if (opened) {
        opened = {
          ...opened,
          rowId: id,
          row: moves.rows.get(id) ?? opened.row,
        };
      }
      write({ active: { rowId: id, columnKey: active.columnKey }, draft });
    },
    openedRow: () => opened?.row,
    keepLive(row) {
      if (!opened) return;
      opened = { ...opened, row: row as TRow };
    },
    takeLive(row, value) {
      if (!opened) return;
      opened = { ...opened, row: row as TRow, initial: value };
      write({ active: state.get().active, draft: value });
    },
    handleKeyDown(event, navigation) {
      if (!state.get().active || isComposingKey(event)) return null;
      if (event.key === "Escape") {
        event.preventDefault();
        cancel();
        return { action: "cancel", commit: null, advanceTarget: null };
      }
      if (event.key === "Enter") {
        event.preventDefault();
        return { action: "commit", commit: commit(), advanceTarget: null };
      }
      if (event.key === "Tab" && navigation) {
        event.preventDefault();
        const result = commit();
        const advanceTarget = result
          ? stepEditableCell({
              rows: navigation.rows,
              columns: navigation.columns,
              rowKey: navigation.rowKey,
              from: { rowId: result.rowId, columnKey: result.columnKey },
              direction: event.shiftKey ? -1 : 1,
            })
          : null;
        return { action: "commit-advance", commit: result, advanceTarget };
      }
      return null;
    },
  };
}

/* ── Save state ────────────────────────────────────────────────────── */

/**
 * A cell's save, while it is in flight or after it failed.
 *
 * @public
 */
export type CellSaveStatus = "saving" | "failed";

/**
 * What a rejected save leaves behind, so the cell can say why and undo.
 *
 * @public
 */
export interface FailedCellSave<TRow> {
  /** The row as it was before the edit. */
  previous: TRow;
  /** The value the reader tried to save. */
  attempted: unknown;
  /** Why the save failed, as the cell shows it. */
  message: string;
}

/**
 * The save state of every tracked cell.
 *
 * @public
 */
export interface CellSaveSnapshot<TRow> {
  /** Cells whose save is in flight. */
  readonly saving: ReadonlySet<string>;
  /** Cells whose save failed. */
  readonly failures: ReadonlyMap<string, FailedCellSave<TRow>>;
}

/**
 * How a save state reports and undoes failures.
 *
 * @public
 */
export interface CellSaveStoreOptions<TRow> {
  /** Put a row back after a rejected save. */
  readonly onRollback?: (previous: TRow, columnKey: string) => void;
  /** Turn a rejection into the sentence the cell shows. */
  readonly formatError?: (error: unknown) => string;
  /** Observe a rejected save. */
  readonly onEditError?: EditEventHandler<TRow>;
}

/**
 * The save state of every commit.
 *
 * @public
 */
export interface CellSaveStore<TRow> {
  /** The save state now. */
  readonly getSnapshot: () => CellSaveSnapshot<TRow>;
  /** Listen for changes. Returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Replace the options. */
  readonly configure: (options: CellSaveStoreOptions<TRow>) => void;
  /**
   * Follow a commit's result. A non-promise settles at once; a promise marks
   * the cell saving until it settles and failed if it rejects. A newer save
   * of the same cell supersedes an older one, whose answer is ignored.
   */
  readonly track: (input: {
    rowId: string;
    columnKey: string;
    previous: TRow;
    attempted: unknown;
    previousValue?: unknown;
    result: unknown;
    /**
     * Receives the row's id once the host has kept the value: a new one when
     * the row was rekeyed while it was saving.
     */
    onSaved?: (rowId: string) => void;
  }) => Promise<boolean>;
  /** Undo a failed save through `onRollback` and clear its mark. */
  readonly rollback: (rowId: string, columnKey: string) => void;
  /** Clear a cell's failure mark. */
  readonly clear: (rowId: string, columnKey: string) => void;
  /** Whether a rejected save can be put back. */
  readonly canRollback: () => boolean;
  /**
   * Move each rekeyed row's saving and failed cells to its new id, and drop
   * the failures of a removed row.
   */
  readonly rekey: (moves: RowRekeyMoves<TRow>) => void;
}

/**
 * The key a cell's save state is kept under.
 *
 * @public
 */
export function cellSaveKey(rowId: string, columnKey: string): string {
  return cellIdentity(rowId, columnKey);
}

/**
 * The sentence a rejection reads as when the host formats nothing.
 *
 * @public
 */
export function defaultSaveErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string" && error !== "") return error;
  return "Could not save";
}

/**
 * A cell's save status.
 *
 * @public
 */
export function cellSaveStatus<TRow>(
  snapshot: CellSaveSnapshot<TRow>,
  rowId: string,
  columnKey: string
): CellSaveStatus | undefined {
  const key = cellSaveKey(rowId, columnKey);
  if (snapshot.saving.has(key)) return "saving";
  return snapshot.failures.has(key) ? "failed" : undefined;
}

/**
 * A cell's failed save, if it has one.
 *
 * @public
 */
export function cellSaveFailure<TRow>(
  snapshot: CellSaveSnapshot<TRow>,
  rowId: string,
  columnKey: string
): FailedCellSave<TRow> | undefined {
  return snapshot.failures.get(cellSaveKey(rowId, columnKey));
}

/**
 * A value-comparable digest of the save state, for a memoized row.
 *
 * @public
 */
export function cellSaveSignature<TRow>(
  snapshot: CellSaveSnapshot<TRow>
): string {
  if (snapshot.saving.size === 0 && snapshot.failures.size === 0) return "";
  return JSON.stringify([
    [...snapshot.saving],
    [...snapshot.failures].map(([key, failure]) => [key, failure.message]),
  ]);
}

/**
 * A value-comparable digest of one row's save state, for that row's memo;
 * empty when none of its cells is saving or failed.
 */
export function cellSaveRowSignature<TRow>(
  snapshot: CellSaveSnapshot<TRow>,
  rowId: string
): string {
  const saving = cellKeysByRow(snapshot.saving).get(rowId);
  const failed = cellKeysByRow(snapshot.failures).get(rowId);
  if (!saving && !failed) return "";
  return JSON.stringify([
    saving ?? [],
    (failed ?? []).map((key) => [key, snapshot.failures.get(key)?.message]),
  ]);
}

/**
 * Create the save state.
 *
 * @public
 */
export function createCellSaveStore<TRow>(
  options: CellSaveStoreOptions<TRow> = {},
  within: { readonly store?: TableStore } = {}
): CellSaveStore<TRow> {
  let current = options;
  const state = stateCell<CellSaveSnapshot<TRow>>(
    "cell-save",
    {
      saving: new Set(),
      failures: new Map(),
    },
    within.store
  );
  const tokens = new Map<string, symbol>();
  // Where each save in flight now lives: a rekey moves its cell while the
  // host is still answering.
  const cellOf = new Map<symbol, { key: string; rowId: string }>();

  const markSaving = (key: string, busy: boolean): void => {
    if (state.get().saving.has(key) === busy) return;
    const saving = new Set(state.get().saving);
    if (busy) saving.add(key);
    else saving.delete(key);
    state.set({ ...state.get(), saving });
  };

  const setFailure = (
    key: string,
    failure: FailedCellSave<TRow> | undefined
  ): void => {
    if (failure === undefined && !state.get().failures.has(key)) return;
    const failures = new Map(state.get().failures);
    if (failure === undefined) failures.delete(key);
    else failures.set(key, failure);
    state.set({ ...state.get(), failures });
  };

  return {
    getSnapshot: state.get,
    subscribe: state.subscribe,
    configure(next) {
      current = next;
    },
    async track(input) {
      const { rowId, columnKey, previous, attempted, previousValue, result } =
        input;
      const key = cellSaveKey(rowId, columnKey);
      if (!isThenable(result)) {
        tokens.delete(key);
        setFailure(key, undefined);
        markSaving(key, false);
        input.onSaved?.(rowId);
        return true;
      }
      const token = Symbol();
      const replaced = tokens.get(key);
      if (replaced) cellOf.delete(replaced);
      tokens.set(key, token);
      cellOf.set(token, { key, rowId });
      const cell = (): { key: string; rowId: string } | undefined => {
        const at = cellOf.get(token);
        return at && tokens.get(at.key) === token ? at : undefined;
      };
      setFailure(key, undefined);
      markSaving(key, true);
      try {
        await result;
        const at = cell();
        if (!at) return false;
        setFailure(at.key, undefined);
        input.onSaved?.(at.rowId);
        return true;
      } catch (error) {
        const at = cell();
        if (!at) return false;
        let message: string;
        try {
          message = (current.formatError ?? defaultSaveErrorMessage)(error);
        } catch {
          message = defaultSaveErrorMessage(error);
        }
        setFailure(at.key, { previous, attempted, message });
        observeEdit(current.onEditError, {
          row: previous,
          rowId: at.rowId,
          columnKey,
          value: attempted,
          previousValue: previousValue ?? previous,
          unit: "cell",
          error: message,
        });
        return false;
      } finally {
        const at = cell();
        cellOf.delete(token);
        if (at) {
          tokens.delete(at.key);
          markSaving(at.key, false);
        }
      }
    },
    rekey(moves) {
      const { ids } = moves;
      for (const key of cellKeysOfRows(state.get().failures, moves.removed)) {
        setFailure(key, undefined);
      }
      const { saving, failures } = state.get();
      const movedSaving = rekeyCellSet(saving, ids);
      const movedFailures = rekeyCellMap(failures, ids);
      if (movedSaving === saving && movedFailures === failures) return;
      const moved = [...tokens].map(([key, token]): [string, symbol] => {
        const [rowId, columnKey] = cellIdentityParts(key);
        const id = ids.get(rowId);
        if (id === undefined) return [key, token];
        const next = cellSaveKey(id, columnKey);
        cellOf.set(token, { key: next, rowId: id });
        return [next, token];
      });
      tokens.clear();
      for (const [key, token] of moved) tokens.set(key, token);
      state.set({
        ...state.get(),
        saving: movedSaving,
        failures: movedFailures,
      });
    },
    rollback(rowId, columnKey) {
      const key = cellSaveKey(rowId, columnKey);
      const failure = state.get().failures.get(key);
      if (!failure) return;
      setFailure(key, undefined);
      current.onRollback?.(failure.previous, columnKey);
    },
    clear(rowId, columnKey) {
      setFailure(cellSaveKey(rowId, columnKey), undefined);
    },
    canRollback: () => current.onRollback !== undefined,
  };
}
