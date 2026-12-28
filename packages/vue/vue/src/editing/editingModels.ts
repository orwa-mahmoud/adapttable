/** Thin, scope-owned projections of the shared editing stores. */
import {
  type BatchEditStore,
  type BatchEditStoreOptions as UseBatchEditingOptions,
  type BatchRowEdit,
  type CellEditHandler,
  type CellEditingState,
  type CellEditSessionOptions as UseCellEditingOptions,
  type CellSaveStoreOptions as UseCellSaveStateOptions,
  type DirtyCellState,
  type DirtyCellStoreOptions,
  type EditableCellController,
  type EditableColumnLike,
  type EditCommitSnapshot,
  type EditConflictHandler,
  type EditConflictPolicy,
  type EditHistoryControllerOptions as UseEditHistoryOptions,
  type EditHistoryState,
  type EditingBundle,
  type EditLifecycle,
  type EditValidationStoreOptions as UseEditValidationOptions,
  type FeatureHostState,
  type RowEditStore,
  type RowEditStoreOptions as UseRowEditingOptions,
} from "@adapttable/core";
import { devWarn, trackDirtyCell } from "@adapttable/core/binding";
import {
  asBatchGesture,
  batchEditingView,
  cellEditingView,
  cellSaveView,
  createBatchEditStore,
  createCellEditSession,
  createCellSaveStore,
  createDeferredEditConflictStore,
  createDirtyCellStore,
  createEditHistory,
  createEditValidationStore,
  createRowEditStore,
  dirtyCellView,
  dirtyMarkerView,
  editableCellController,
  editConflictView,
  editHistoryView,
  editValidationView,
  readCellValue,
  recordingCellEdit,
  resolveEditHistory,
  rowEditingView,
  validationKey,
} from "@adapttable/core/editing";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onScopeDispose,
  type Ref,
  type ShallowRef,
  shallowRef,
  toValue,
  watch,
} from "vue";

import {
  type ExternalStoreOptions,
  requireScope,
  useDrawnControls,
  useExternalStore,
  useScopeActivity,
} from "../store";
import { followRowRekeyMoves, injectTableStore } from "../tableStore";
import { useClearedValidation, useRevision } from "./cellScope";

export function useCellEditing<TRow>(
  input: MaybeRefOrGetter<UseCellEditingOptions<TRow>> = {},
  activity: ExternalStoreOptions = {}
) {
  requireScope("useCellEditing");
  const table = injectTableStore();
  const session = createCellEditSession(toValue(input), { store: table });
  followRowRekeyMoves(table, session);
  watch(
    () => toValue(input),
    (options) => session.configure(options),
    { flush: "sync" }
  );
  const snapshot = useExternalStore(session, activity);
  onScopeDispose(() => {
    session.configure({});
    session.close();
  });
  return computed(() => cellEditingView(session, snapshot.value));
}
export function useCellSaveState<TRow>(
  input: MaybeRefOrGetter<UseCellSaveStateOptions<TRow>> = {},
  activity: ExternalStoreOptions = {}
) {
  requireScope("useCellSaveState");
  const table = injectTableStore();
  const store = createCellSaveStore(toValue(input), { store: table });
  followRowRekeyMoves(table, store);
  watch(
    () => toValue(input),
    (options) => store.configure(options),
    { flush: "sync" }
  );
  const snapshot = useExternalStore(store, activity);
  onScopeDispose(() => store.configure({}));
  return computed(() =>
    cellSaveView(store, snapshot.value, toValue(input).onRollback !== undefined)
  );
}
export function useEditValidation<TRow>(
  input: MaybeRefOrGetter<UseEditValidationOptions<TRow>> = {},
  activity: ExternalStoreOptions = {}
) {
  requireScope("useEditValidation");
  const table = injectTableStore();
  const store = createEditValidationStore(toValue(input), { store: table });
  followRowRekeyMoves(table, store);
  const pending = new Map<
    string,
    { rowId: string; columnKey: string; count: number }
  >();
  watch(
    [() => toValue(input).validateRow, () => toValue(input).applyEdit],
    () => {
      for (const target of pending.values())
        store.clear(target.rowId, target.columnKey);
      store.configure(toValue(input));
    },
    { flush: "sync" }
  );
  const snapshot = useExternalStore(store, activity);
  let disposed = false;
  const check: typeof store.check = async (value) => {
    if (disposed) return { allowed: false };
    const key = validationKey(value.target.rowId, value.target.columnKey);
    const target = pending.get(key) ?? { ...value.target, count: 0 };
    target.count += 1;
    pending.set(key, target);
    try {
      return await store.check(value);
    } finally {
      target.count -= 1;
      if (target.count === 0) pending.delete(key);
    }
  };
  onScopeDispose(() => {
    disposed = true;
    store.clearAll();
    store.configure({});
    pending.clear();
  });
  return computed(() => ({
    ...editValidationView(
      store,
      snapshot.value,
      toValue(input).validateRow !== undefined
    ),
    check,
  }));
}
export type DirtyEdits = Readonly<
  Pick<DirtyCellState, "count" | "confirm" | "confirmRow" | "confirmAll">
>;
export interface UseDirtyCellsOptions extends DirtyCellStoreOptions {
  readonly onDirtyChange?: (dirty: DirtyEdits) => void;
}
export function useDirtyCells(
  input: MaybeRefOrGetter<UseDirtyCellsOptions> = {},
  activity: ExternalStoreOptions = {}
) {
  requireScope("useDirtyCells");
  const table = injectTableStore();
  const store = createDirtyCellStore(toValue(input), { store: table });
  followRowRekeyMoves(table, store);
  watch(
    () => toValue(input).enabled,
    (enabled) => {
      if (!enabled) store.confirmAll();
    },
    { flush: "sync" }
  );
  watch(
    () => toValue(input),
    (options) => store.configure(options),
    { flush: "sync" }
  );
  const snapshot = useExternalStore(store, activity);
  const view = computed(() => dirtyCellView(store, snapshot.value));
  watch(
    [view, () => toValue(input).onDirtyChange],
    ([value, notify]) => {
      const { count, confirm, confirmRow, confirmAll } = value;
      notify?.({ count, confirm, confirmRow, confirmAll });
    },
    { immediate: true, flush: "sync" }
  );
  onScopeDispose(() => store.configure({ enabled: false }));
  return view;
}
/**
 * What a row or batch store runs with. A component put away by KeepAlive edits
 * nothing, yet a save its host already has still settles: a success closes the
 * edit and a refusal keeps the draft with its error. A validation still running
 * is dropped, as nothing was sent.
 */
function unitOptions<TOptions extends { readonly enabled?: boolean }>(
  options: TOptions,
  active: boolean,
  commit: EditCommitSnapshot | undefined
): TOptions & { readonly enabled: boolean } {
  const answered = commit !== undefined && commit.phase !== "validating";
  return {
    ...options,
    enabled: options.enabled === true && (active || answered),
  };
}
/** What a row's store and a batch's do alike. */
interface UnitStore<TOptions> {
  readonly dispose?: () => void;
  readonly getSnapshot: () => { readonly commit?: EditCommitSnapshot };
  readonly configure: (options: TOptions) => void;
}
/** Keeps a row or batch store on its options, and starts a new one once it is turned off. */
function followUnitOptions<
  TOptions extends { readonly enabled?: boolean },
  TStore extends UnitStore<TOptions>,
>(
  store: ShallowRef<TStore>,
  create: () => TStore,
  input: MaybeRefOrGetter<TOptions>,
  active: Readonly<Ref<boolean>>
): void {
  watch(
    () => toValue(input).enabled === true,
    (enabled, previous) => {
      if (previous && !enabled) {
        store.value.dispose?.();
        store.value = create();
      }
    },
    { flush: "sync" }
  );
  watch(
    () =>
      unitOptions(
        toValue(input),
        active.value,
        store.value.getSnapshot().commit
      ),
    (options) => store.value.configure(options),
    { flush: "sync" }
  );
}
export function useRowEditing<TRow>(
  input: MaybeRefOrGetter<UseRowEditingOptions<TRow>>,
  activity: ExternalStoreOptions = {}
) {
  requireScope("useRowEditing");
  const localActive = useScopeActivity();
  const active = computed(
    () => localActive.value && (toValue(activity.active) ?? true)
  );
  const table = injectTableStore();
  const create = () =>
    createRowEditStore(unitOptions(toValue(input), active.value, undefined), {
      store: table,
    });
  const store = shallowRef(create());
  followRowRekeyMoves<TRow>(table, {
    rekey: (moves) => store.value.rekey(moves),
  });
  followUnitOptions(store, create, input, active);
  // While away the store may still wait for its host; the reader's own actions
  // start nothing.
  const actions = computed<RowEditStore<TRow>>(() => {
    const owner = store.value;
    return {
      ...owner,
      begin: (row, rowId) => {
        if (active.value) owner.begin(row, rowId);
      },
      setDraft: (columnKey, value) => {
        if (active.value) owner.setDraft(columnKey, value);
      },
      save: () => {
        if (active.value) owner.save();
      },
    };
  });
  const snapshot = useExternalStore(store, activity);
  onScopeDispose(() => {
    store.value.configure({ enabled: false, columns: [] });
    store.value.cancel();
    store.value.dispose?.();
  });
  return computed(() =>
    rowEditingView(actions.value, snapshot.value, toValue(input).featureHost)
  );
}
export function useBatchEditing<TRow>(
  input: MaybeRefOrGetter<UseBatchEditingOptions<TRow>>,
  activity: ExternalStoreOptions = {}
) {
  requireScope("useBatchEditing");
  const localActive = useScopeActivity();
  const active = computed(
    () => localActive.value && (toValue(activity.active) ?? true)
  );
  const table = injectTableStore();
  const create = () =>
    createBatchEditStore(unitOptions(toValue(input), active.value, undefined), {
      store: table,
    });
  const store = shallowRef(create());
  followRowRekeyMoves<TRow>(table, {
    rekey: (moves) => store.value.rekey(moves),
  });
  followUnitOptions(store, create, input, active);
  // While away the store may still wait for its host; the reader's own actions
  // start nothing.
  const actions = computed<BatchEditStore<TRow>>(() => {
    const owner = store.value;
    return {
      ...owner,
      setDraft: (row, rowId, columnKey, value) => {
        if (active.value) owner.setDraft(row, rowId, columnKey, value);
      },
      saveAll: () => {
        if (active.value) owner.saveAll();
      },
    };
  });
  const snapshot = useExternalStore(store, activity);
  onScopeDispose(() => {
    store.value.configure({ enabled: false, columns: [] });
    store.value.cancelAll();
    store.value.dispose?.();
  });
  return computed(() =>
    batchEditingView(actions.value, snapshot.value, toValue(input))
  );
}
export function useEditHistory<TRow>(
  input: MaybeRefOrGetter<UseEditHistoryOptions<TRow>>,
  activity: ExternalStoreOptions = {}
) {
  requireScope("useEditHistory");
  const table = injectTableStore();
  const store = createEditHistory(toValue(input), { store: table });
  followRowRekeyMoves(table, store);
  const ownerActive = useScopeActivity();
  const active = computed(
    () => ownerActive.value && (toValue(activity.active) ?? true)
  );
  const drawn = useDrawnControls(active);
  let disposed = false;
  watch(
    () => toValue(input).enabled,
    (enabled) => {
      if (!enabled) store.clear();
    },
    { flush: "sync" }
  );
  const undo = () =>
    !disposed && active.value && toValue(input).enabled ? store.undo() : 0;
  const redo = () =>
    !disposed && active.value && toValue(input).enabled ? store.redo() : 0;
  // Armed while put away too: a save sent before that is kept once it succeeds.
  watch(
    () => toValue(input),
    (options) => store.configure(options),
    { flush: "sync", immediate: true }
  );
  const snapshot = useExternalStore(store, activity);
  onScopeDispose(() => {
    disposed = true;
    store.configure({ enabled: false, columns: [] });
    store.clear();
  });
  return computed(() => ({
    ...editHistoryView(
      store,
      snapshot.value,
      toValue(input).enabled && drawn.value
    ),
    undo,
    redo,
  }));
}
/**
 * The table's undo history, for a control of the host's own.
 *
 * @public
 */
export interface EditHistoryHandle {
  /** Put the last gesture back. Returns how many cells were restored. */
  readonly undo: () => number;
  /** Do the last undone gesture again. Returns how many cells were rewritten. */
  readonly redo: () => number;
  /** Forget every gesture. */
  readonly clear: () => void;
  /** Whether anything can be undone right now. */
  readonly canUndo: boolean;
  /** Whether anything can be redone right now. */
  readonly canRedo: boolean;
}
/**
 * How deep the undo history goes, and who is told of it.
 *
 * @public
 */
export interface EditHistoryOptions {
  /** How many gestures to keep. Defaults to 50. */
  readonly depth?: number;
  /**
   * Told the history whenever `canUndo` or `canRedo` changes, and once on
   * mount, so a control of your own can undo, redo and enable itself.
   */
  readonly onChange?: (history: EditHistoryHandle) => void;
}
export interface TableEditingOptions<TRow>
  extends EditLifecycle<TRow>, UseEditValidationOptions<TRow> {
  readonly rows: readonly TRow[];
  readonly columns: readonly EditableColumnLike<TRow>[];
  readonly rowKey: (row: TRow) => string;
  readonly onCellEdit?: CellEditHandler<TRow>;
  readonly rowEditing?: boolean;
  readonly onRowEdit?: NonNullable<UseRowEditingOptions<TRow>["onRowEdit"]>;
  readonly batchEditing?: boolean;
  readonly onBatchEdit?: NonNullable<
    UseBatchEditingOptions<TRow>["onBatchEdit"]
  >;
  readonly onEditRollback?: NonNullable<
    UseCellSaveStateOptions<TRow>["onRollback"]
  >;
  readonly formatEditError?: NonNullable<
    UseCellSaveStateOptions<TRow>["formatError"]
  >;
  readonly dirtyIndicators?: boolean;
  readonly onDirtyChange?: (dirty: DirtyEdits) => void;
  readonly editHistory?: boolean | EditHistoryOptions;
  readonly rowVersion?: (row: TRow) => string | number;
  readonly editConflictPolicy?: EditConflictPolicy;
  readonly onEditConflict?: EditConflictHandler<TRow>;
  /** The pointer gesture that opens a cell's editor; `"doubleClick"` by default. */
  readonly editActivation?: "doubleClick" | "click";
  readonly featureHost?: FeatureHostState;
  readonly conflictLabels?: NonNullable<EditingBundle<TRow>["conflictLabels"]>;
}
export interface TableEditingModel<TRow> {
  readonly bundle: ComputedRef<EditingBundle<TRow>>;
  readonly history: ComputedRef<EditHistoryState<TRow>>;
}
const HISTORY_WITHOUT_REPLAY =
  "editHistory() has nothing to undo row or batch edits with: undo writes each cell back through `editing(onCellEdit)`. Add `editing()` beside `rowEditing()` or `batchEditing()`.";
/** One cell edit lifecycle, with every write sent to the latest host callback. */
export function useTableEditing<TRow>(
  input: MaybeRefOrGetter<TableEditingOptions<TRow>>,
  activity: ExternalStoreOptions = {}
): TableEditingModel<TRow> {
  requireScope("useTableEditing");
  const options = computed(() => toValue(input));
  const localActive = useScopeActivity();
  const active = computed(
    () => localActive.value && (toValue(activity.active) ?? true)
  );
  const lifecycle = { active };
  let disposed = false;
  const cell = useCellEditing(
    () => ({
      onEditStart: options.value.onEditStart,
      onEditCancel: options.value.onEditCancel,
    }),
    lifecycle
  );
  // Stable configuration projections avoid aborting a check for unrelated row renders.
  const validationConfig = computed(() => ({
    validateRow: options.value.validateRow,
    applyEdit: options.value.applyEdit,
  }));
  const validation = useEditValidation(validationConfig, lifecycle);
  const saving = useCellSaveState(
    () => ({
      onRollback: options.value.onEditRollback,
      formatError: options.value.formatEditError,
      onEditError: options.value.onEditError,
    }),
    lifecycle
  );
  const dirty = useDirtyCells(
    () => ({
      enabled:
        options.value.dirtyIndicators === true ||
        options.value.onDirtyChange !== undefined,
      onDirtyChange: options.value.onDirtyChange,
    }),
    lifecycle
  );
  /** Whether an edit may start: a table put away or gone writes nothing. */
  const live = () => !disposed && active.value;
  const commit: CellEditHandler<TRow> = (row, key, value) =>
    live() ? options.value.onCellEdit?.(row, key, value) : undefined;
  const history = useEditHistory(
    () => ({
      ...resolveEditHistory(options.value.editHistory),
      enabled:
        resolveEditHistory(options.value.editHistory).enabled &&
        options.value.onCellEdit !== undefined,
      columns: options.value.columns,
      getRowId: options.value.rowKey,
      onCellEdit: commit,
    }),
    lifecycle
  );
  const record = history.value.record;
  const recorded = recordingCellEdit(commit, record);
  const onCellEdit: CellEditHandler<TRow> = (row, key, value) =>
    live() ? recorded?.(row, key, value) : undefined;
  const unitTable = injectTableStore();
  const unitSaves = createCellSaveStore<TRow>({}, { store: unitTable });
  followRowRekeyMoves(unitTable, unitSaves);
  const unitMarks: Pick<DirtyCellState, "mark" | "confirm"> = {
    mark: (rowId, columnKey) => dirty.value.mark(rowId, columnKey),
    confirm: (rowId, columnKey) => {
      if (!disposed) dirty.value.confirm(rowId, columnKey);
    },
  };
  const trackUnit = (edits: readonly BatchRowEdit<TRow>[], result: unknown) => {
    for (const edit of edits)
      for (const [columnKey, value] of Object.entries(edit.patch)) {
        const column = options.value.columns.find(
          (item) => item.key === columnKey
        );
        trackDirtyCell(unitMarks, unitSaves, {
          rowId: edit.rowId,
          columnKey,
          previous: edit.row,
          attempted: value,
          previousValue: column ? readCellValue(edit.row, column) : undefined,
          result,
        });
      }
    return result;
  };
  const rowHandler = computed(() => options.value.onRowEdit);
  const onRowEdit = computed<
    NonNullable<UseRowEditingOptions<TRow>["onRowEdit"]>
  >(() => {
    const handler = rowHandler.value;
    const commit = asBatchGesture<TRow>((edits) => {
      const edit = edits[0];
      return edit
        ? trackUnit(edits, handler?.(edit.row, edit.patch))
        : undefined;
    }, record)!;
    return (row, patch) =>
      live()
        ? commit([{ row, rowId: options.value.rowKey(row), patch }])
        : undefined;
  });
  const batchHandler = computed(() => options.value.onBatchEdit);
  const batchCommit = computed<
    NonNullable<UseBatchEditingOptions<TRow>["onBatchEdit"]>
  >(() => {
    const handler = batchHandler.value;
    const commit = asBatchGesture<TRow>(
      (edits) => trackUnit(edits, handler?.(edits)),
      record
    )!;
    return (edits) => (live() ? commit(edits) : undefined);
  });
  const batchMode = computed(
    () =>
      options.value.batchEditing === true &&
      options.value.onBatchEdit !== undefined
  );
  const rowMode = computed(
    () =>
      !batchMode.value &&
      options.value.rowEditing === true &&
      options.value.onRowEdit !== undefined
  );
  const rowEditing = useRowEditing<TRow>(
    () => ({
      ...options.value,
      enabled: rowMode.value,
      onRowEdit: onRowEdit.value,
    }),
    lifecycle
  );
  const batchEditing = useBatchEditing<TRow>(
    () => ({
      ...options.value,
      enabled: batchMode.value,
      onBatchEdit: batchCommit.value,
    }),
    lifecycle
  );
  watch(
    () =>
      resolveEditHistory(options.value.editHistory).enabled &&
      !options.value.onCellEdit &&
      (rowMode.value || batchMode.value),
    (unreplayed) => {
      if (unreplayed) devWarn(HISTORY_WITHOUT_REPLAY);
    },
    { immediate: true, flush: "sync" }
  );
  const historyObserver = () => {
    const { editHistory } = options.value;
    return typeof editHistory === "object" ? editHistory.onChange : undefined;
  };
  watch(
    [
      active,
      () => historyObserver() !== undefined,
      () => history.value.canUndo,
      () => history.value.canRedo,
    ],
    ([live, , canUndo, canRedo]) => {
      if (!live) return;
      const { undo, redo, clear } = history.value;
      historyObserver()?.({ undo, redo, clear, canUndo, canRedo });
    },
    { immediate: true }
  );
  const conflictTable = injectTableStore();
  const conflicts = createDeferredEditConflictStore<TRow>({
    store: conflictTable,
  });
  followRowRekeyMoves(conflictTable, conflicts);
  const conflictSnapshot = useExternalStore(conflicts, lifecycle);
  const conflict = computed(() =>
    editConflictView(conflicts, conflictSnapshot.value)
  );
  const clearActiveValidation = () => {
    const target = cell.value.active;
    if (target) validation.value.clear(target.rowId, target.columnKey);
  };
  const state = computed<CellEditingState>(() => ({
    ...cell.value,
    begin: (...args) => {
      if (disposed || !active.value) return;
      clearActiveValidation();
      cell.value.begin(...args);
    },
    setDraft: (value) => {
      if (disposed || !active.value) return;
      clearActiveValidation();
      cell.value.setDraft(value);
    },
    cancel: () => {
      clearActiveValidation();
      cell.value.cancel();
    },
  }));
  watch(
    [() => options.value.rows, () => options.value.columns, cell],
    () => {
      const current = options.value;
      const editing = cell.value;
      editing.discardIfRowMissing(current.rows, (row) =>
        current.rowKey(row as TRow)
      );
      conflict.value.reconcile({
        rows: current.rows,
        columns: current.columns,
        rowKey: current.rowKey,
        rowVersion: current.rowVersion,
        policy: current.editConflictPolicy ?? "ask",
        onEditConflict: current.onEditConflict,
        active: cell.value.active,
        openedRow: cell.value.openedRow() as TRow | undefined,
        draft: cell.value.draft,
        keep: cell.value.keepLive,
        take: cell.value.takeLive,
      });
    },
    { immediate: true, flush: "sync" }
  );
  watch(
    [() => options.value.onCellEdit, active],
    ([callback, enabled]) => {
      if (!callback || !enabled) clearActiveValidation();
      if (!callback) cell.value.close();
    },
    { flush: "sync" }
  );
  // Registered after the edit models, so it turns on once they have read what
  // settled while the table was put away: a saved row is not a conflict then.
  const settled = useScopeActivity();
  watch(
    [
      settled,
      active,
      () => options.value.rows,
      () => options.value.columns,
      rowEditing,
      rowMode,
      batchEditing,
      batchMode,
    ],
    () => {
      if (!settled.value || !active.value) return;
      const current = options.value;
      const shared = {
        rows: current.rows,
        columns: current.columns,
        rowKey: current.rowKey,
        policy: current.editConflictPolicy ?? "ask",
        onEditConflict: current.onEditConflict,
      };
      if (batchMode.value) {
        const state = batchEditing.value;
        conflict.value.reconcileBatch({
          ...shared,
          entries: state.entries,
          accept: state.acceptSeeds,
          take: state.takeSeeds,
        });
      } else {
        const state = rowEditing.value;
        conflict.value.reconcileRow({
          ...shared,
          activeRowId: rowMode.value ? state.activeRowId : null,
          openedRow: state.openedRow(),
          seeds: state.seeds(),
          drafts: state.drafts,
          accept: state.acceptSeeds,
          take: state.takeSeeds,
        });
      }
    },
    { immediate: true, flush: "sync" }
  );
  watch(
    [() => rowEditing.value.activeRowId, batchMode],
    ([rowId, batch]) => {
      if (rowId !== null || batch) {
        clearActiveValidation();
        cell.value.close();
      }
    },
    { flush: "sync" }
  );
  onScopeDispose(() => {
    disposed = true;
    validation.value.clearAll();
  });
  const bundle = computed<EditingBundle<TRow>>(() => {
    const row = rowEditing.value;
    const batch = batchEditing.value;
    return {
      onCellEdit: options.value.onCellEdit ? onCellEdit : undefined,
      state: state.value,
      validation: validation.value,
      saving: saving.value,
      rowEditing: rowMode.value
        ? {
            ...row,
            save: () => {
              const id = rowEditing.value.activeRowId;
              if (
                id !== null &&
                rowEditing.value.save === row.save &&
                !conflict.value.isRowContested(id)
              )
                row.save();
            },
          }
        : undefined,
      batch: batchMode.value
        ? {
            ...batch,
            saveAll: () => {
              if (
                batchEditing.value.saveAll === batch.saveAll &&
                !conflict.value.anyContested
              )
                batch.saveAll();
            },
          }
        : undefined,
      dirty: dirtyMarkerView(
        dirty.value,
        options.value.dirtyIndicators === true
      ),
      lifecycle: options.value,
      conflict: conflict.value,
      conflictLabels: options.value.conflictLabels,
      featureHost: options.value.featureHost,
      activation: options.value.editActivation,
    };
  });
  return { bundle, history };
}
export function useEditableCell<TRow>(
  input: MaybeRefOrGetter<Parameters<typeof editableCellController<TRow>>[0]>
) {
  const active = useScopeActivity();
  const raw = computed(() => editableCellController(toValue(input)));
  const revision = useRevision(() => {
    const props = toValue(input);
    return [
      props.rowId,
      props.column.key,
      props.editing?.state.close,
      props.editing?.state.active,
    ];
  });
  const clearValidation = useClearedValidation(active, () => toValue(input));
  onScopeDispose(clearValidation);
  return computed(() => {
    const ticket = revision.value;
    const allowed = () => active.value && ticket === revision.value;
    const editing = () => allowed() && raw.value.mode === "editing";
    return {
      ...raw.value,
      begin: () => {
        if (allowed()) raw.value.begin();
      },
      setDraft: (value: string) => {
        if (editing()) raw.value.setDraft(value);
      },
      commit: () => {
        if (editing()) raw.value.commit();
      },
      cancel: () => {
        if (editing()) raw.value.cancel();
      },
      commitOnBlur: () => {
        if (editing()) raw.value.commitOnBlur();
      },
      onEditorKeyDown: (
        event: Parameters<EditableCellController<TRow>["onEditorKeyDown"]>[0]
      ) => {
        if (editing()) raw.value.onEditorKeyDown(event);
      },
      rollback: () => {
        if (allowed()) raw.value.rollback();
      },
      dismissFailure: () => {
        if (allowed()) raw.value.dismissFailure();
      },
      keepConflict: () => {
        if (editing()) raw.value.keepConflict();
      },
      takeConflict: () => {
        if (editing()) raw.value.takeConflict();
      },
    };
  });
}
