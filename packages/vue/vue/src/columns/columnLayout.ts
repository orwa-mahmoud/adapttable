/** Vue projection of core's controllable column layout. */
import {
  type ColumnGroupRecord,
  type ColumnLayoutState,
  type UseColumnLayoutResult,
} from "@adapttable/core";
import {
  columnLayoutVisibleColumns,
  columnPinInsets,
  createColumnLayoutController,
  type TableStore,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onScopeDispose,
  toValue,
  watchEffect,
} from "vue";

import type { ColumnDef } from "../columnDef";
import { scheduleTick } from "../scheduleTick";
import { type MaybeRefOrGetterOptional, useExternalStore } from "../store";
import { injectTableStore } from "../tableStore";
import { COLUMN_MEASURES } from "./columnMeasures";
import { LAYOUT_MEASURES, type MeasuredLayout } from "./layoutMeasures";

export interface ColumnLayoutOptions {
  /**
   * The table's store to keep the layout in; the store of the table this
   * component is inside, or one of its own, when absent.
   */
  readonly store?: TableStore;
  readonly columnLayout?: MaybeRefOrGetterOptional<ColumnLayoutState>;
  readonly defaultColumnLayout?: Partial<ColumnLayoutState>;
  readonly onColumnLayoutChange?: (next: ColumnLayoutState) => void;
  readonly onColumnRename?: (key: string, name: string) => void;
}
export type ColumnLayout<TRow> = Omit<
  UseColumnLayoutResult<TRow>,
  "visibleColumns"
> & {
  readonly visibleColumns: readonly ColumnDef<TRow>[];
};
/**
 * What `useColumnLayout` reads: the columns, the layout options, and the
 * column groups with whether they collapse.
 *
 * @public
 */
export interface UseColumnLayoutOptions<TRow> extends ColumnLayoutOptions {
  /** Every declared column. */
  readonly columns: readonly ColumnDef<TRow>[];
  /** The column groups, by group key. */
  readonly columnGroups?: ReadonlyMap<string, ColumnGroupRecord<TRow>>;
  /** Group headers collapse. */
  readonly collapsibleColumnGroups?: boolean;
}
/**
 * The table's column layout: hidden, pinned, ordered, sized and renamed
 * columns, kept in the table's store.
 *
 * @public
 */
export function useColumnLayout<TRow>(
  input: MaybeRefOrGetter<UseColumnLayoutOptions<TRow>>
): ComputedRef<ColumnLayout<TRow>> {
  const options = (): UseColumnLayoutOptions<TRow> => toValue(input);
  // One computed per field: a caller that builds a fresh input object on
  // every read wakes only what reads the field that actually changed.
  const columnsRef = computed(() => options().columns);
  const groupsRef = computed(() => options().columnGroups);
  const collapsibleRef = computed(
    () => options().collapsibleColumnGroups === true
  );
  const columns = (): readonly ColumnDef<TRow>[] => columnsRef.value;
  const groups = (): ReadonlyMap<string, ColumnGroupRecord<TRow>> | undefined =>
    groupsRef.value;
  const collapsible = (): boolean => collapsibleRef.value;
  const controller = createColumnLayoutController<TRow, ColumnDef<TRow>>(
    options().defaultColumnLayout,
    { store: options().store ?? injectTableStore() }
  );
  let disposed = false;
  onScopeDispose(() => {
    disposed = true;
  });
  const controlled = computed(() => toValue(options().columnLayout));
  const reconcile = (): void => {
    const current = options();
    controller.store.control({
      value: controlled.value,
      onChange: (next) => {
        current.onColumnLayoutChange?.(next);
        scheduleTick(() => {
          if (!disposed) reconcile();
        });
      },
    });
    controller.configure({
      columns: columns(),
      onColumnRename: current.onColumnRename,
      columnGroups: groups(),
      collapsibleColumnGroups: collapsible(),
    });
  };
  watchEffect(reconcile, { flush: "sync" });
  const own = useExternalStore(controller.store);
  const state = computed(() => controlled.value ?? own.value);
  const visibleColumns = computed(() =>
    columnLayoutVisibleColumns(columns(), state.value, {
      columnGroups: groups(),
      collapsibleColumnGroups: collapsible(),
    })
  );
  return computed((): ColumnLayout<TRow> & MeasuredLayout => {
    const current = state.value;
    const visible = visibleColumns.value;
    let insets: ReturnType<typeof columnPinInsets> | undefined;
    return {
      state: current,
      visibleColumns: visible,
      isHidden: (key) => current.hidden.includes(key),
      pinOffset: (key) => {
        insets ??= columnPinInsets(visible, current);
        return insets.get(key);
      },
      setHidden: controller.setHidden,
      toggleVisible: controller.toggleVisible,
      setPinned: controller.setPinned,
      setWidth: controller.setWidth,
      setName: controller.setName,
      resetName: controller.resetName,
      move: controller.move,
      setOrder: controller.setOrder,
      reset: controller.reset,
      toggleColumnGroup: controller.toggleColumnGroup,
      [LAYOUT_MEASURES]: COLUMN_MEASURES,
    };
  });
}
