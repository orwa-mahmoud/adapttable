/** Selection remains a host-controlled value when selectedIds is supplied. */
import { type TableLabels } from "@adapttable/core";
import {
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
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  shallowReactive,
  type ShallowRef,
  shallowRef,
  toValue,
  watch,
} from "vue";

import {
  type MaybeRefOrGetterOptional,
  useExternalStore,
  useScopeActivity,
} from "../store";
import { followRowRekeys, injectTableStore } from "../tableStore";
import type { SelectionCheckboxAttrs } from "./checkboxControl";
export interface RowSelectionOptions<TRow> {
  /** Suspend selection requests without discarding the controlled or local value. */
  readonly enabled?: MaybeRefOrGetterOptional<boolean>;
  readonly rows: MaybeRefOrGetter<readonly TRow[]>;
  readonly rowKey: (row: TRow) => string;
  readonly selectedIds?: MaybeRefOrGetterOptional<readonly string[]>;
  readonly defaultSelectedIds?: readonly string[];
  readonly onSelectionChange?: (ids: string[]) => void;
  readonly labels?: MaybeRefOrGetterOptional<TableLabels>;
  readonly acrossPages?: MaybeRefOrGetter<boolean>;
}
export interface RowSelection {
  readonly selectedIds: ComputedRef<ReadonlySet<string>>;
  readonly selectedCount: ComputedRef<number>;
  readonly headerState: ComputedRef<HeaderSelectionState>;
  readonly allMatching: Readonly<{ readonly value: boolean }>;
  readonly state: ComputedRef<SelectionState>;
  isSelected(id: string): boolean;
  toggle(id: string): void;
  toggleAll(): void;
  clear(): void;
  replace(this: void, ids: readonly string[] | undefined): void;
  toggleGroupLeaves(ids: readonly string[]): void;
  selectAllMatching(): void;
  rowCheckboxAttrs(id: string): SelectionCheckboxAttrs;
  headerCheckboxAttrs(): SelectionCheckboxAttrs;
}
/**
 * Row selection over the current rows.
 *
 * @param input - The rows, their ids and the host's selection.
 * @param active - Whether the selection may act. Left out, it follows the
 *   component or scope this is called in.
 *
 * @public
 */
export function useRowSelection<TRow>(
  input: MaybeRefOrGetter<RowSelectionOptions<TRow>>,
  active: Readonly<ShallowRef<boolean>> = useScopeActivity()
): RowSelection {
  const options = computed(() => toValue(input));
  const enabled = computed(() => toValue(options.value.enabled) ?? true);
  const available = computed(() => active.value && enabled.value);
  const lifetime = shallowRef(0);
  watch(
    [active, enabled],
    ([live, allowed], [wasLive, wasAllowed]) => {
      if ((wasLive && !live) || (wasAllowed && !allowed)) lifetime.value++;
    },
    { flush: "sync" }
  );
  const own = shallowRef<ReadonlySet<string>>(
    new Set(options.value.defaultSelectedIds)
  );
  const controlled = computed(() => toValue(options.value.selectedIds));
  const selectedIds = computed(() =>
    controlled.value === undefined ? own.value : new Set(controlled.value)
  );
  let previousRows:
    | { readonly rows: readonly TRow[]; readonly ids: readonly string[] }
    | undefined;
  const visibleRows = computed(() => {
    const previous = previousRows;
    const rows = [...toValue(options.value.rows)];
    const rowKey = options.value.rowKey;
    const ids = rows.map((row) => rowKey(row));
    const current =
      previous?.rows.length === rows.length &&
      rows.every(
        (row, index) =>
          Object.is(row, previous.rows[index]) &&
          ids[index] === previous.ids[index]
      )
        ? previous
        : { rows, ids };
    previousRows = current;
    return current;
  });
  const visibleIds = computed(() => visibleRows.value.ids);
  const ownedAction = <TArgs extends unknown[]>(
    action: (...args: TArgs) => void
  ) => {
    const owner = visibleRows.value;
    const version = lifetime.value;
    const admitted = enabled.value;
    return (...args: TArgs): void => {
      if (
        admitted &&
        available.value &&
        version === lifetime.value &&
        owner === visibleRows.value
      )
        action(...args);
    };
  };
  // A row's control acts while its row is drawn and the selection lives; it
  // does not hold the visible-rows array, so a data write that replaces the
  // array leaves every other row's control, and its drawing, as it is.
  const ownedRowAction = (id: string, action: () => void) => {
    const version = lifetime.value;
    const admitted = enabled.value;
    return (): void => {
      if (
        admitted &&
        available.value &&
        version === lifetime.value &&
        visibleIds.value.includes(id)
      )
        action();
    };
  };
  const headerState = computed(() =>
    headerSelectionOf(visibleIds.value, selectedIds.value)
  );
  const labels = computed(() =>
    resolveTableLabels(toValue<TableLabels | undefined>(options.value.labels))
  );
  const scope = createAllMatchingScope();
  const allMatching = useExternalStore(scope);
  // Host-provided ids replace the broad scope without emitting a write back.
  // Narrow synchronously so same-turn bulk actions see only those ids.
  // The ids of a rekey the host accepts are the same rows, so the scope stays.
  // So do the same ids in a new list, which a host's redraw can hand over.
  let moved: ReadonlySet<string> | undefined;
  watch(
    controlled,
    (ids, previous) => {
      const same = (known: ReadonlySet<string> | undefined): boolean =>
        known?.size === ids?.length &&
        ids?.every((id) => known?.has(id)) === true;
      const accepted = same(moved) || same(previous && new Set(previous));
      moved = undefined;
      if (!accepted) scope.narrow();
    },
    { flush: "sync" }
  );
  // A selected row stays selected under its new id; the host hears the move.
  followRowRekeys<TRow>(injectTableStore(), (log) => {
    const current = selectedIds.value;
    const next = rekeyIdSet(current, rekeyedIds(log, options.value.rowKey));
    if (next === current || !available.value) return;
    if (controlled.value === undefined) own.value = next;
    else moved = next;
    options.value.onSelectionChange?.([...next]);
  });
  const acrossPages = computed(
    () => toValue(options.value.acrossPages) ?? false
  );
  watch(
    acrossPages,
    (enabled) => {
      if (!enabled) scope.narrow();
    },
    { immediate: true, flush: "sync" }
  );
  const commit = (next: ReadonlySet<string>): void => {
    if (!available.value) return;
    scope.narrow();
    if (controlled.value === undefined) own.value = next;
    options.value.onSelectionChange?.([...next]);
  };
  // Each row reads its own membership, so a change to one row's selection
  // re-runs that row's readers and no other row's.
  const membership = shallowReactive(new Set<string>());
  watch(
    selectedIds,
    (next) => {
      for (const id of membership) if (!next.has(id)) membership.delete(id);
      for (const id of next) membership.add(id);
    },
    { flush: "sync", immediate: true }
  );
  const isSelected = (id: string): boolean => membership.has(id);
  const toggle = (id: string): void => commit(toggleId(selectedIds.value, id));
  const toggleAll = (): void =>
    commit(toggleIds(selectedIds.value, visibleIds.value));
  const clear = (): void => commit(new Set());
  const replace = (ids: readonly string[] | undefined): void =>
    commit(new Set(ids));
  const toggleGroupLeaves = (ids: readonly string[]): void =>
    commit(toggleIds(selectedIds.value, ids));
  const selectAllMatching = (): void => {
    if (available.value) scope.select(acrossPages.value);
  };
  return {
    selectedIds,
    selectedCount: computed(() => selectedIds.value.size),
    headerState,
    allMatching,
    isSelected,
    toggle,
    toggleAll,
    clear,
    replace,
    toggleGroupLeaves,
    selectAllMatching,
    state: computed(() => ({
      selectedIds: selectedIds.value,
      selectedCount: selectedIds.value.size,
      headerState: headerState.value,
      visibleIds: [...visibleIds.value],
      allMatching: allMatching.value,
      acrossPages: acrossPages.value,
      isSelected,
      toggle: ownedAction(toggle),
      toggleAll: ownedAction(toggleAll),
      clear: ownedAction(clear),
      replace: ownedAction(replace),
      toggleGroupLeaves: ownedAction(toggleGroupLeaves),
      selectAllMatching: ownedAction(selectAllMatching),
    })),
    // `checked` and `indeterminate` are read when a control draws them, so a
    // model that holds these attributes does not follow the selection.
    rowCheckboxAttrs: (id) => ({
      type: "checkbox",
      "aria-label": labels.value.selectRow,
      get checked() {
        return isSelected(id);
      },
      ...(!enabled.value ? { disabled: true } : {}),
      onChange: ownedRowAction(id, () => toggle(id)),
    }),
    headerCheckboxAttrs: () => ({
      type: "checkbox",
      "aria-label": labels.value.selectAll,
      get checked() {
        return headerState.value === "all";
      },
      get indeterminate() {
        return headerState.value === "some";
      },
      ...(!enabled.value ? { disabled: true } : {}),
      onChange: ownedAction(toggleAll),
    }),
  };
}
