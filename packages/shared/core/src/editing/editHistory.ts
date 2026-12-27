/**
 * Undo and redo, without the table ever owning the data.
 *
 * The boundary is the whole design: AdaptTable never mutates rows, so it
 * cannot "restore" anything. What it can do is remember the value a cell held
 * before an edit and, on undo, COMMIT that value back through `onCellEdit` —
 * the same call the original edit made. Everything the host wrapped around
 * editing (validation, a mutation, an optimistic update, a toast) runs on the
 * way back exactly as it ran on the way out.
 *
 * A gesture is one entry, not one cell. Pasting two hundred cells and pressing
 * undo once puts all two hundred back, because that is what a person means by
 * "undo that paste" — and it is why the batch routes record themselves rather
 * than each cell recording itself.
 */
import type { CellEdit } from "../focus/cellEdits";
import type { RowRekeyMoves } from "../state/rowRekeys";
import type { TableStore } from "../state/tableStore";
import { getPath } from "../utils/path";
import { type EditableColumnLike, parseColumnDraft } from "./cellEditing";
import type { BatchRowEdit } from "./editContracts";
import { PREPARE_RECORDING, recordedGesture } from "./recordedGesture";
import { offerReplay } from "./replayResult";
import { isThenable, stateCell } from "./storePlumbing";

/**
 * Whether a table keeps an edit history, and how deep: `true` for the
 * default depth, or the number of edits to keep.
 *
 * @public
 */
export type EditHistoryInput = boolean | { readonly depth?: number };

/**
 * The host's commit channel — what an undo replays through.
 *
 * @public
 */
export type CellEditHandler<TRow> = (
  row: TRow,
  key: string,
  nextValue: unknown
) => unknown;

/**
 * What an edit history needs: whether it runs, how deep it goes, how a cell's
 * value is read before it changes, and where a replay goes.
 *
 * @public
 */
export interface EditHistoryControllerOptions<TRow> {
  /** Off unless the host asked for it; when false nothing is recorded. */
  readonly enabled: boolean;
  /** How many gestures to remember. Defaults to 50. */
  readonly depth?: number;
  /** The columns, for reading a cell's value before it changes. */
  readonly columns: readonly (Pick<
    EditableColumnLike<TRow>,
    "key" | "editable" | "editor" | "parseValue"
  > & {
    readonly editValue?: (row: TRow) => unknown;
    readonly sortValue?: (row: TRow) => unknown;
  })[];
  /** The host's commit channel — every replay goes back out through it. */
  readonly onCellEdit?: CellEditHandler<TRow>;
  /** Row identity, so an undo follows a row that was given another id. */
  readonly getRowId?: (row: TRow) => string;
}

/**
 * What an edit history offers — the state a binding hands its chrome.
 *
 * @public
 */
export interface EditHistoryState<TRow> {
  /**
   * Whether the host armed a history at all.
   *
   * `canUndo` answers "is there something to put back", which is false
   * both when the feature is off and when nothing has been edited yet.
   * Chrome that should not exist without a history needs the other
   * question, and this is it.
   */
  enabled: boolean;
  /** Whether anything can be undone right now. */
  canUndo: boolean;
  /** Whether anything can be redone right now. */
  canRedo: boolean;
  /**
   * Put the last gesture back, through the host's own commit channel.
   *
   * @returns How many cells were restored; zero when there was nothing to undo.
   */
  undo: () => number;
  /**
   * Do the last undone gesture again.
   *
   * @returns How many cells were rewritten; zero when there was nothing to redo.
   */
  redo: () => number;
  /** Forget everything — what a host calls when the data is replaced. */
  clear: () => void;
  /**
   * Record a batch as ONE gesture. Records nothing when history is off, in
   * which case the caller's own handler still runs.
   */
  record: (edits: readonly CellEdit<TRow>[]) => void;
}

/**
 * The edit history: the stack, plus the rules for what a gesture records and
 * where its replay goes.
 *
 * @public
 */
export interface EditHistoryController<TRow> {
  /** The stack's counts now. */
  readonly getSnapshot: () => EditHistorySnapshot;
  /** Listen for changes. Returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Replace the options. */
  readonly configure: (options: EditHistoryControllerOptions<TRow>) => void;
  /** Record a gesture, reading each cell's value before it changes. */
  readonly record: (edits: readonly CellEdit<TRow>[]) => void;
  /** Replay the last gesture backwards. */
  readonly undo: () => number;
  /** Replay the last undone gesture forwards. */
  readonly redo: () => number;
  /** Forget everything. */
  readonly clear: () => void;
  /**
   * Aim every gesture at the rows' new ids. Register the history with
   * `onRowRekeyMoves`; it needs `getRowId`.
   */
  readonly rekey: (moves: RowRekeyMoves<TRow>) => void;
}

/**
 * Create an edit history.
 *
 * @typeParam TRow - The row type.
 * @param options - See {@link EditHistoryControllerOptions}.
 * @returns The controller; records nothing while `enabled` is false.
 *
 * @public
 */
export function createEditHistory<TRow>(
  options: EditHistoryControllerOptions<TRow>,
  within: { readonly store?: TableStore } = {}
): EditHistoryController<TRow> {
  let current = options;
  const stack = createEditHistoryStack<TRow>(within);
  let generation = 0;
  // Gestures whose save is still running: a new row gets its id from the very
  // answer they wait for.
  const waiting = new Set<EditHistoryEntry<TRow>>();
  const prepare = (
    edits: readonly CellEdit<TRow>[]
  ): ((kept: boolean) => void) => {
    if (!current.enabled || edits.length === 0) return () => undefined;
    const version = generation;
    const entry = editHistoryEntry(edits, (edit) => {
      const column = current.columns.find(
        (item) => item.key === edit.columnKey
      );
      return column ? { value: readCellValue(edit.row, column) } : undefined;
    });
    waiting.add(entry);
    return (kept) => {
      waiting.delete(entry);
      if (!kept || version !== generation || !current.enabled) return;
      stack.record(entry, current.depth ?? DEFAULT_EDIT_HISTORY_DEPTH);
    };
  };
  const record = Object.assign(
    (edits: readonly CellEdit<TRow>[]) => prepare(edits)(true),
    { [PREPARE_RECORDING]: prepare }
  );

  // An undo does not rewrite the host's data: it COMMITS the previous value
  // back through the host's own channel, so whatever wraps editing runs on
  // the way back exactly as it ran on the way out. A replay the host refuses
  // changed nothing, so the gesture goes back where it was taken from.
  const replay = (step: "undo" | "redo"): number => {
    const { enabled, onCellEdit } = current;
    offerReplay(undefined);
    if (!enabled || !onCellEdit) return 0;
    const entry = stack[step]();
    if (!entry) return 0;
    const version = generation;
    const giveBack = (): void => {
      if (version === generation) stack.giveBack(entry);
    };
    const edits = entry[step];
    const pending: PromiseLike<unknown>[] = [];
    try {
      for (const edit of edits) {
        const result = onCellEdit(edit.row, edit.columnKey, edit.value);
        if (isThenable(result)) pending.push(result);
      }
    } catch (error) {
      // The cells before it may still be saving; their answers are not ours.
      void Promise.allSettled(pending);
      giveBack();
      throw error;
    }
    if (pending.length > 0)
      offerReplay(
        Promise.all(pending).then(
          () => undefined,
          (error: unknown) => {
            giveBack();
            throw error;
          }
        )
      );
    return edits.length;
  };

  return {
    getSnapshot: stack.getSnapshot,
    subscribe: stack.subscribe,
    configure(next) {
      if (current.enabled && !next.enabled) generation++;
      current = next;
    },
    record,
    undo: () => replay("undo"),
    redo: () => replay("redo"),
    clear: () => {
      generation++;
      stack.clear();
    },
    rekey(moves) {
      const { getRowId } = current;
      if (!getRowId || moves.ids.size === 0) return;
      const follow = (edits: readonly CellEdit<TRow>[]): CellEdit<TRow>[] =>
        edits.map((edit) => {
          const id = moves.ids.get(getRowId(edit.row));
          const row = id === undefined ? undefined : moves.rows.get(id);
          return row === undefined ? edit : { ...edit, row };
        });
      for (const entry of [...waiting, ...stack.entries()]) {
        entry.undo = follow(entry.undo);
        entry.redo = follow(entry.redo);
      }
    },
  };
}

/**
 * The state a binding hands its chrome, read off one snapshot.
 *
 * @param history - The controller the actions go to.
 * @param snapshot - The stack's counts.
 * @param enabled - Whether the host armed a history.
 * @returns The history state.
 *
 * @public
 */
export function editHistoryView<TRow>(
  history: EditHistoryController<TRow>,
  snapshot: EditHistorySnapshot,
  enabled: boolean
): EditHistoryState<TRow> {
  return {
    enabled,
    canUndo: enabled && snapshot.past > 0,
    canRedo: enabled && snapshot.future > 0,
    undo: history.undo,
    redo: history.redo,
    clear: history.clear,
    record: history.record,
  };
}

/**
 * The `editHistory` prop, resolved: whether a history runs, and how deep.
 *
 * @param editHistory - The prop as the host wrote it.
 * @returns Whether it is armed, and its depth when the host set one.
 *
 * @public
 */
export function resolveEditHistory(editHistory: EditHistoryInput | undefined): {
  readonly enabled: boolean;
  readonly depth: number | undefined;
} {
  return {
    enabled: editHistory !== undefined && editHistory !== false,
    depth: typeof editHistory === "object" ? editHistory.depth : undefined,
  };
}

/**
 * The commit channel to hand the chrome: each successful inline commit is a
 * one-cell gesture. History captures the previous value before the host runs.
 *
 * Batch routes (paste, fill) must NOT go through it — they record themselves
 * through `asGesture`, so that two hundred pasted cells undo in one press
 * rather than two hundred.
 *
 * @param onCellEdit - The host's channel, or `undefined` when cells do not edit.
 * @param record - The history's `record`.
 * @returns The recording channel, or `undefined` when there is no channel.
 *
 * @public
 */
export function recordingCellEdit<TRow>(
  onCellEdit: CellEditHandler<TRow> | undefined,
  record: (edits: readonly CellEdit<TRow>[]) => void
): CellEditHandler<TRow> | undefined {
  if (!onCellEdit) return undefined;
  return (row, key, nextValue) =>
    recordedGesture(record, [{ row, columnKey: key, value: nextValue }], () =>
      onCellEdit(row, key, nextValue)
    );
}

/* ── Undo / redo ───────────────────────────────────────────────────── */

/**
 * One gesture: the edits it made, and the edits that put it back.
 *
 * @public
 */
export interface EditHistoryEntry<TRow> {
  /** The edits the gesture made. */
  redo: readonly CellEdit<TRow>[];
  /** The edits that undo it. */
  undo: readonly CellEdit<TRow>[];
}

/**
 * How much can be undone and redone.
 *
 * @public
 */
export interface EditHistorySnapshot {
  /** Gestures that can be undone. */
  readonly past: number;
  /** Gestures that can be redone. */
  readonly future: number;
}

/**
 * The undo and redo stacks.
 *
 * @public
 */
export interface EditHistoryStack<TRow> {
  /** The stack depths now. */
  readonly getSnapshot: () => EditHistorySnapshot;
  /** Listen for changes. Returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
  /** Push a gesture, keeping at most `depth`, and drop every redo. */
  readonly record: (entry: EditHistoryEntry<TRow>, depth: number) => void;
  /** Pop the last gesture onto the redo stack and hand it back. */
  readonly undo: () => EditHistoryEntry<TRow> | undefined;
  /** Pop the last undone gesture back and hand it back. */
  readonly redo: () => EditHistoryEntry<TRow> | undefined;
  /** Put a gesture back where the last undo or redo took it from. */
  readonly giveBack: (entry: EditHistoryEntry<TRow>) => void;
  /** Every gesture kept, undone ones included. */
  readonly entries: () => readonly EditHistoryEntry<TRow>[];
  /** Forget every gesture. */
  readonly clear: () => void;
}

/**
 * How many gestures a history keeps when the host does not say.
 *
 * @public
 */
export const DEFAULT_EDIT_HISTORY_DEPTH = 50;

/**
 * Create the undo and redo stacks.
 *
 * @public
 */
export function createEditHistoryStack<TRow>(
  within: { readonly store?: TableStore } = {}
): EditHistoryStack<TRow> {
  let past: EditHistoryEntry<TRow>[] = [];
  let future: EditHistoryEntry<TRow>[] = [];
  /** Counts new gestures: one drops every redo, a refused redo's included. */
  let recorded = 0;
  /** Where an undo or a redo took each gesture from. */
  const taken = new WeakMap<
    EditHistoryEntry<TRow>,
    { readonly undone: boolean; readonly at: number; readonly recorded: number }
  >();
  const state = stateCell<EditHistorySnapshot>(
    "edit-history",
    { past: 0, future: 0 },
    within.store
  );
  const sync = (): void => {
    state.set({ past: past.length, future: future.length });
  };
  return {
    getSnapshot: state.get,
    subscribe: state.subscribe,
    record(entry, depth) {
      const limit = Math.max(0, Math.trunc(depth));
      past = limit > 0 ? [...past, entry].slice(-limit) : [];
      future = [];
      recorded++;
      sync();
    },
    undo() {
      const entry = past.at(-1);
      if (!entry) return undefined;
      past = past.slice(0, -1);
      future = [...future, entry];
      taken.set(entry, { undone: true, at: past.length, recorded });
      sync();
      return entry;
    },
    redo() {
      const entry = future.at(-1);
      if (!entry) return undefined;
      future = future.slice(0, -1);
      past = [...past, entry];
      taken.set(entry, { undone: false, at: future.length, recorded });
      sync();
      return entry;
    },
    giveBack(entry) {
      const from = taken.get(entry);
      if (!from) return;
      taken.delete(entry);
      past = past.filter((item) => item !== entry);
      future = future.filter((item) => item !== entry);
      if (from.undone) past.splice(from.at, 0, entry);
      else if (from.recorded === recorded) future.splice(from.at, 0, entry);
      sync();
    },
    entries: () => [...past, ...future],
    clear() {
      past = [];
      future = [];
      sync();
    },
  };
}

/**
 * Whether the draft shows the column's own field in the form an edit commits:
 * the committed value put there gives the same draft, and nothing there does
 * not. Then the field is the exact previous value, which the draft may round.
 * Otherwise — cents stored and whole units edited, a draft read from another
 * field, a dotted key — only the committed value is one the host's edit
 * handler is known to take.
 */
function draftShowsField<TRow>(
  row: TRow,
  key: string,
  editValue: (row: TRow) => unknown,
  draft: string,
  committed: unknown
): boolean {
  const draftWith = (value: unknown): unknown => {
    try {
      return editValue({ ...row, [key]: value });
    } catch {
      return undefined;
    }
  };
  return draftWith(committed) === draft && draftWith(undefined) !== draft;
}

/**
 * A cell's current value as an undo would restore it, in the form an edit
 * commits: the field at the column's key, else — for a column with no such
 * field — its `editValue` or `sortValue`. A column whose `editValue` shows the
 * field in another form gives that draft, read back through its `parseValue` or
 * its editor. An empty (`null`) field stays empty.
 *
 * @public
 */
export function readCellValue<TRow>(
  row: TRow,
  column: EditHistoryControllerOptions<TRow>["columns"][number]
): unknown {
  const { key, editable, editor, editValue, parseValue, sortValue } = column;
  const stored = getPath(row, key);
  if (!editValue || stored === null) {
    return stored === undefined && sortValue ? sortValue(row) : stored;
  }
  const draft = editValue(row);
  if (typeof draft !== "string") return draft;
  let committed: unknown;
  try {
    committed = parseColumnDraft(
      { key, editable, editor, parseValue },
      draft,
      row
    );
  } catch {
    // A parser that refuses the old draft must not refuse the new edit.
    return stored;
  }
  return typeof stored === typeof committed &&
    draftShowsField(row, key, editValue, draft, committed)
    ? stored
    : committed;
}

/**
 * The history entry for a gesture: the edits, and for each one whose column
 * is known, the value it replaces.
 *
 * @public
 */
export function editHistoryEntry<TRow>(
  edits: readonly CellEdit<TRow>[],
  readValue: (edit: CellEdit<TRow>) => { value: unknown } | undefined
): EditHistoryEntry<TRow> {
  const undo = edits.flatMap((edit) => {
    const read = readValue(edit);
    return read
      ? [{ row: edit.row, columnKey: edit.columnKey, value: read.value }]
      : [];
  });
  return { redo: edits.map((edit) => ({ ...edit })), undo };
}

/**
 * Wrap a paste or fill handler so the batch is recorded as ONE gesture.
 *
 * @public
 */
export function asGesture<TRow>(
  apply: ((edits: CellEdit<TRow>[]) => unknown) | undefined,
  record: (edits: readonly CellEdit<TRow>[]) => void
): ((edits: CellEdit<TRow>[]) => unknown) | undefined {
  if (!apply) return undefined;
  return (edits) => recordedGesture(record, edits, () => apply(edits));
}

/**
 * The cell edits a batch save is made of.
 *
 * @public
 */
export function cellsOfBatch<TRow>(
  edits: readonly BatchRowEdit<TRow>[]
): CellEdit<TRow>[] {
  const cells: CellEdit<TRow>[] = [];
  for (const edit of edits) {
    for (const [columnKey, value] of Object.entries(edit.patch)) {
      cells.push({ row: edit.row, columnKey, value });
    }
  }
  return cells;
}

/**
 * Wrap a batch save so the whole batch is recorded as ONE gesture.
 *
 * @public
 */
export function asBatchGesture<TRow>(
  apply: ((edits: readonly BatchRowEdit<TRow>[]) => unknown) | undefined,
  record: (edits: readonly CellEdit<TRow>[]) => void
): ((edits: readonly BatchRowEdit<TRow>[]) => unknown) | undefined {
  if (!apply) return undefined;
  return (edits) =>
    recordedGesture(record, cellsOfBatch(edits), () => apply(edits));
}
