/**
 * In-place cell, row and batch editing for Angular: core's sessions as
 * signals.
 */
import {
  type BatchEditHandler,
  type BatchEditingState,
  type CellEditingState,
  type EditableColumnLike,
  type EditEventHandler,
  type FeatureHostState,
  type RowEditHandler,
  type RowEditingState,
} from "@adapttable/core";
import {
  batchEditingView,
  type BatchEditStoreOptions,
  cellEditingView,
  createBatchEditStore,
  createCellEditSession,
  createRowEditStore,
  rowEditingView,
  type RowEditStoreOptions,
} from "@adapttable/core/editing";
import {
  assertInInjectionContext,
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  type Signal,
} from "@angular/core";

import { keepFocusNear, keepRowFocus } from "../focus/focusNear";
import {
  type ExternalStore,
  fromStore,
  type MaybeSignal,
  readMaybe,
} from "../store";
import { followRowRekeyMoves, tableStoreOf } from "../tableStore";

export type { BatchRowEdit, CellEditHandler } from "@adapttable/core";
export type {
  BatchEditHandler,
  BatchEditingState,
  CellEditingState,
  RowEditHandler,
  RowEditingState,
};

/**
 * Lifecycle observers for `injectCellEditing`.
 *
 * @public
 */
export interface CellEditingInjectOptions<TRow = unknown> {
  /** An editor opened. */
  readonly onEditStart?: EditEventHandler<TRow>;
  /** The reader threw the draft away (Escape, or switching cells). */
  readonly onEditCancel?: EditEventHandler<TRow>;
  /**
   * A commit reached the host. Carried for `editing` extras parity;
   * the session itself does not fire it — {@link editableCellController} does
   * through the editing bundle's lifecycle.
   */
  readonly onEditCommit?: EditEventHandler<TRow>;
  /** The injector to run in. Omit to use the current injection context. */
  readonly injector?: Injector;
}

/**
 * Options for {@link injectRowEditing}.
 *
 * @public
 */
export interface RowEditingInjectOptions<TRow> extends Pick<
  RowEditStoreOptions<TRow>,
  | "validateRow"
  | "applyEdit"
  | "formatEditError"
  | "onEditError"
  | "onValidationFail"
> {
  /** Whether row editing is armed. */
  readonly enabled?: MaybeSignal<boolean>;
  /** The columns, for seeding drafts and parsing them back. */
  readonly columns: MaybeSignal<readonly EditableColumnLike<TRow>[]>;
  /** The host's write for a committed row. */
  readonly onRowEdit?: RowEditHandler<TRow>;
  /** An editor opened on this row. */
  readonly onEditStart?: EditEventHandler<TRow>;
  /** The reader threw the drafts away. */
  readonly onEditCancel?: EditEventHandler<TRow>;
  /** The host received the patch. */
  readonly onEditCommit?: EditEventHandler<TRow>;
  /** The table that owns these editors. */
  readonly featureHost?: FeatureHostState;
  /** The injector to run in. */
  readonly injector?: Injector;
}

/**
 * Options for {@link injectBatchEditing}.
 *
 * @public
 */
export interface BatchEditingInjectOptions<TRow> extends Pick<
  BatchEditStoreOptions<TRow>,
  | "validateRow"
  | "applyEdit"
  | "formatEditError"
  | "onEditError"
  | "onValidationFail"
> {
  /** Whether batch editing is armed. */
  readonly enabled?: MaybeSignal<boolean>;
  /** The columns, for seeding drafts and parsing them back. */
  readonly columns: MaybeSignal<readonly EditableColumnLike<TRow>[]>;
  /** The host's write for every pending row at once. */
  readonly onBatchEdit?: BatchEditHandler<TRow>;
  /** A row became pending. */
  readonly onEditStart?: EditEventHandler<TRow>;
  /** The reader threw a pending row away. */
  readonly onEditCancel?: EditEventHandler<TRow>;
  /** The host received the batch. */
  readonly onEditCommit?: EditEventHandler<TRow>;
  /** The table that owns these editors. */
  readonly featureHost?: FeatureHostState;
  /** The injector to run in. */
  readonly injector?: Injector;
}

/**
 * Run `closing` as a store stops editing, while the page still shows the
 * editors: the store tells its listeners before Angular draws again.
 */
function whenEditingEnds<T>(
  store: ExternalStore<T>,
  isEditing: (snapshot: T) => boolean,
  closing: () => void,
  injector: Injector
): void {
  let editing = isEditing(store.getSnapshot());
  const stop = store.subscribe(() => {
    const now = isEditing(store.getSnapshot());
    if (editing && !now) closing();
    editing = now;
  });
  injector.get(DestroyRef).onDestroy(stop);
}

/**
 * Headless editing state machine: one active cell, draft value, and the
 * Enter / Escape / Tab keyboard flow.
 *
 * @param options - Optional start/cancel observers.
 * @returns The state machine as a signal.
 *
 * @public
 */
export function injectCellEditing<TRow = unknown>(
  options: CellEditingInjectOptions<TRow> = {}
): Signal<CellEditingState> {
  if (!options.injector) assertInInjectionContext(injectCellEditing);
  const injector = options.injector ?? inject(Injector);
  const session = createCellEditSession<TRow>(
    { onEditStart: options.onEditStart, onEditCancel: options.onEditCancel },
    { store: tableStoreOf(injector) }
  );
  effect(
    () => {
      session.configure({
        onEditStart: options.onEditStart,
        onEditCancel: options.onEditCancel,
      });
    },
    { injector }
  );
  const snapshot = fromStore(session, { injector });
  followRowRekeyMoves(injector, session);
  return computed(() => cellEditingView(session, snapshot()));
}

/**
 * Headless state for editing a row as one unit.
 *
 * @param options - See {@link RowEditingInjectOptions}.
 * @returns The state as a signal.
 *
 * @public
 */
export function injectRowEditing<TRow>(
  options: RowEditingInjectOptions<TRow>
): Signal<RowEditingState<TRow>> {
  if (!options.injector) assertInInjectionContext(injectRowEditing);
  const injector = options.injector ?? inject(Injector);
  const storeOptions = () => ({
    enabled: readMaybe(options.enabled) ?? false,
    columns: readMaybe(options.columns),
    onRowEdit: options.onRowEdit,
    onEditStart: options.onEditStart,
    onEditCancel: options.onEditCancel,
    onEditCommit: options.onEditCommit,
    featureHost: options.featureHost,
    validateRow: options.validateRow,
    applyEdit: options.applyEdit,
    formatEditError: options.formatEditError,
    onEditError: options.onEditError,
    onValidationFail: options.onValidationFail,
  });
  const store = createRowEditStore<TRow>(storeOptions(), {
    store: tableStoreOf(injector),
  });
  effect(
    () => {
      store.configure(storeOptions());
    },
    { injector }
  );
  const snapshot = fromStore(store, { injector });
  followRowRekeyMoves(injector, store);
  whenEditingEnds(
    store,
    (now) => now.activeRowId !== null,
    () => keepRowFocus(injector),
    injector
  );
  return computed(() => rowEditingView(store, snapshot(), options.featureHost));
}

/**
 * Headless state for many pending row edits saved in one go.
 *
 * @param options - See {@link BatchEditingInjectOptions}.
 * @returns The state as a signal.
 *
 * @public
 */
export function injectBatchEditing<TRow>(
  options: BatchEditingInjectOptions<TRow>
): Signal<BatchEditingState<TRow>> {
  if (!options.injector) assertInInjectionContext(injectBatchEditing);
  const injector = options.injector ?? inject(Injector);
  const storeOptions = () => ({
    enabled: readMaybe(options.enabled) ?? false,
    columns: readMaybe(options.columns),
    onBatchEdit: options.onBatchEdit,
    onEditStart: options.onEditStart,
    onEditCancel: options.onEditCancel,
    onEditCommit: options.onEditCommit,
    featureHost: options.featureHost,
    validateRow: options.validateRow,
    applyEdit: options.applyEdit,
    formatEditError: options.formatEditError,
    onEditError: options.onEditError,
    onValidationFail: options.onValidationFail,
  });
  const store = createBatchEditStore<TRow>(storeOptions(), {
    store: tableStoreOf(injector),
  });
  effect(
    () => {
      store.configure(storeOptions());
    },
    { injector }
  );
  const snapshot = fromStore(store, { injector });
  followRowRekeyMoves(injector, store);
  whenEditingEnds(
    store,
    (now) => now.entries.length > 0,
    () => keepFocusNear("batch-edit-bar", injector),
    injector
  );
  return computed(() =>
    batchEditingView(store, snapshot(), {
      columns: readMaybe(options.columns),
      featureHost: options.featureHost,
    })
  );
}
