/**
 * Row selection as signals: which rows are selected, the tri-state of the
 * select-all box, and the attributes of both checkboxes.
 *
 * Uncontrolled by default. Pass `selectedIds` to control it: the table then
 * shows exactly those ids and reports every change through
 * `onSelectionChange`, leaving the host to decide.
 */
import { type TableLabels } from "@adapttable/core";
import {
  createControllableStore,
  headerSelectionOf,
  type HeaderSelectionState,
  rekeyedIds,
  rekeyIdSet,
  resolveTableLabels,
  type SelectionState,
  toggleId,
  toggleIds,
} from "@adapttable/core/binding";
import { createAllMatchingScope } from "@adapttable/core/selection";
import {
  assertInInjectionContext,
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  type Signal,
  untracked,
} from "@angular/core";

import type { Attrs } from "../attrContracts";
import {
  fromStore,
  type MaybeSignal,
  type MaybeSignalOptional,
  readMaybe,
} from "../store";
import { followRowRekeys, tableStoreOf } from "../tableStore";

/**
 * Options for {@link injectSelection}.
 *
 * @public
 */
export interface SelectionInjectOptions<TRow> {
  /** The rows on screen — what select-all selects. */
  readonly rows: Signal<readonly TRow[]>;
  /** A row's stable id. */
  readonly rowKey: (row: TRow) => string;
  /** The selected ids, to control the selection. Omit to let it keep its own. */
  readonly selectedIds?: MaybeSignalOptional<readonly string[]>;
  /** The table's own selection to start from, when the host holds none. */
  readonly defaultSelectedIds?: readonly string[];
  /** Every change, as the full list of selected ids. */
  readonly onSelectionChange?: (ids: string[]) => void;
  /** Labels for the checkboxes' accessible names, over the English defaults. */
  readonly labels?: MaybeSignalOptional<TableLabels>;
  /**
   * Whether the source can answer for rows beyond the ones on screen, so
   * "select all N matching" can be offered. Defaults to `true`.
   */
  readonly acrossPages?: MaybeSignal<boolean>;
  /** Clear selection when the result set changes, but not on first mount. */
  readonly resetKey?: MaybeSignal<unknown>;
  /** The injector whose lifetime the selection follows. */
  readonly injector?: Injector;
}

/**
 * The selection a table renders from.
 *
 * @public
 */
export interface RowSelection {
  /** The selected ids. */
  readonly selectedIds: Signal<ReadonlySet<string>>;
  /** How many ids are selected. */
  readonly selectedCount: Signal<number>;
  /** Whether every, some or none of the rows on screen are selected. */
  readonly headerState: Signal<HeaderSelectionState>;
  /** Whether one id is selected. */
  readonly isSelected: (id: string) => boolean;
  /** Flip one id. */
  readonly toggle: (id: string) => void;
  /** Select every row on screen, or clear them when all are selected. */
  readonly toggleAll: () => void;
  /** Clear the selection. */
  readonly clear: () => void;
  /** Replace the selection with these ids, or clear it when omitted. */
  readonly replace: (ids: readonly string[] | undefined) => void;
  /** Flip a group's leaves as one: select the missing, or clear them all. */
  readonly toggleGroupLeaves: (ids: readonly string[]) => void;
  /** Whether the reader chose every matching row, across every page. */
  readonly allMatching: Signal<boolean>;
  /** Extend the selection to every matching row. */
  readonly selectAllMatching: () => void;
  /**
   * The selection in the shape every binding hands a kit's controls — what
   * the bulk-actions bar reads.
   */
  readonly state: Signal<SelectionState>;
  /** A row's checkbox: its name, its state and its toggle. */
  readonly rowCheckboxAttrs: (id: string) => Attrs;
  /** The select-all checkbox: its name, its tri-state and its toggle. */
  readonly headerCheckboxAttrs: () => Attrs;
}

/**
 * Row selection for a table. Hand the result to `injectDataTable`'s
 * `selection` so each row states whether it is selected.
 *
 * @param options - See {@link SelectionInjectOptions}.
 * @returns The selection; see {@link RowSelection}.
 *
 * @public
 */
export function injectSelection<TRow>(
  options: SelectionInjectOptions<TRow>
): RowSelection {
  if (!options.injector) assertInInjectionContext(injectSelection);
  const injector = options.injector ?? inject(Injector);
  const destroyRef = injector.get(DestroyRef);
  const store = createControllableStore<ReadonlySet<string>>(
    new Set(options.defaultSelectedIds),
    {
      observeUncontrolled: true,
      store: tableStoreOf(injector),
    }
  );
  const own = fromStore(store, { injector });
  const controlled = computed(() => {
    const ids = options.selectedIds && readMaybe(options.selectedIds);
    return ids === undefined ? undefined : new Set(ids);
  });
  const selectedIds = computed(() => controlled() ?? own());
  const visibleIds = computed(() => options.rows().map(options.rowKey));
  const headerState = computed(() =>
    headerSelectionOf(visibleIds(), selectedIds())
  );
  const labels = computed(() =>
    resolveTableLabels(options.labels && readMaybe(options.labels))
  );

  const scope = createAllMatchingScope();
  const scopeSnapshot = fromStore(scope, { injector });
  const acrossPages = computed(() =>
    options.acrossPages === undefined ? true : readMaybe(options.acrossPages)
  );
  const resetKey = computed(() => readMaybe(options.resetKey));
  let previousResetKey = untracked(resetKey);
  const allMatching = computed(
    () =>
      acrossPages() &&
      scopeSnapshot() &&
      Object.is(previousResetKey, resetKey())
  );
  const onChange = (next: ReadonlySet<string>): void => {
    options.onSelectionChange?.([...next]);
  };
  const control = (): void => {
    store.control({ value: untracked(controlled), onChange });
  };
  const commit = (next: ReadonlySet<string>): void => {
    if (destroyRef.destroyed) return;
    // Any explicit change narrows the scope back to concrete ids.
    scope.narrow();
    control();
    store.commit(next);
  };
  // A selected row stays selected under its new id; the host hears the move.
  followRowRekeys<TRow>(injector, (log) => {
    const current = untracked(selectedIds);
    const next = rekeyIdSet(current, rekeyedIds(log, options.rowKey));
    if (next === current) return;
    control();
    store.commit(next);
  });
  effect(
    () => {
      const key = resetKey();
      const allowed = acrossPages();
      untracked(() => {
        if (!allowed) scope.narrow();
        if (Object.is(previousResetKey, key)) return;
        previousResetKey = key;
        // Scope can be broad even with no explicit ids to clear.
        scope.narrow();
        control();
        if (store.current().size > 0) store.commit(new Set());
      });
    },
    { injector }
  );
  const isSelected = (id: string): boolean => selectedIds().has(id);
  const toggle = (id: string): void => {
    commit(toggleId(selectedIds(), id));
  };
  const toggleAll = (): void => {
    commit(toggleIds(selectedIds(), visibleIds()));
  };
  const clear = (): void => {
    commit(new Set());
  };
  const replace = (ids: readonly string[] | undefined): void => {
    commit(new Set(ids));
  };
  const toggleGroupLeaves = (ids: readonly string[]): void => {
    commit(toggleIds(selectedIds(), ids));
  };
  const selectAllMatching = (): void => {
    if (!destroyRef.destroyed) scope.select(acrossPages());
  };
  // A row's checkbox record stands while its state does, so selecting one row
  // leaves every other checkbox alone.
  const rowCheckboxes = computed(() => {
    visibleIds();
    labels();
    return new Map<string, Attrs>();
  });
  const rowCheckboxAttrs = (id: string): Attrs => {
    const held = rowCheckboxes();
    const checked = isSelected(id);
    const known = held.get(id);
    if (known?.checked === checked) return known;
    const attrs: Attrs = {
      type: "checkbox",
      "aria-label": labels().selectRow,
      checked,
      onChange: () => {
        toggle(id);
      },
    };
    held.set(id, attrs);
    return attrs;
  };

  return {
    selectedIds,
    selectedCount: computed(() => selectedIds().size),
    headerState,
    isSelected,
    toggle,
    toggleAll,
    clear,
    replace,
    toggleGroupLeaves,
    allMatching,
    selectAllMatching,
    state: computed(() => ({
      selectedIds: selectedIds(),
      selectedCount: selectedIds().size,
      headerState: headerState(),
      isSelected,
      toggle,
      toggleGroupLeaves,
      toggleAll,
      clear,
      replace,
      visibleIds: visibleIds(),
      allMatching: allMatching(),
      selectAllMatching,
      acrossPages: acrossPages(),
    })),
    rowCheckboxAttrs,
    headerCheckboxAttrs: () => ({
      type: "checkbox",
      "aria-label": labels().selectAll,
      checked: headerState() === "all",
      indeterminate: headerState() === "some",
      onChange: toggleAll,
    }),
  };
}
