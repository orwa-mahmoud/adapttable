/**
 * The live selection a table draws. The features that select rows carry it
 * in their patch, so a table without one never loads it.
 */
import { sourceCapabilities, type TableSource } from "@adapttable/core";
import { selectionResetKey } from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type ShallowRef,
  toValue,
  watch,
} from "vue";

import type { TableRowInventory } from "../hierarchy/rowInventory";
import { withLiveSelection } from "../rows/liveSelection";
import type { ResolvedTableOptions } from "../shell/shellContract";
import { type RowSelection, useRowSelection } from "./selection";

/** What a table's selection is made from. */
export interface TableSelectionInput<TRow> {
  /** The table's options, each read when it is needed. */
  readonly options: () => ResolvedTableOptions<TRow>;
  /** The ids to start from, as the selection is made. */
  readonly defaultSelectedIds: () => readonly string[] | undefined;
  /** The table's source. */
  readonly source: () => TableSource<TRow>;
  /** The rows the table draws and holds. */
  readonly rowInventory: () => TableRowInventory<TRow>;
  /** Whether the table is live; unset, the calling scope decides. */
  readonly active: Readonly<ShallowRef<boolean>> | undefined;
}

/** The two faces of one selection, while rows are selectable. */
export interface TableSelection {
  /** The selection by the ids the host holds. */
  readonly selection: ComputedRef<RowSelection | undefined>;
  /** The same selection by row key, as the table draws it. */
  readonly rowSelection: ComputedRef<RowSelection | undefined>;
}

function useTableSelection<TRow>(
  input: TableSelectionInput<TRow>
): TableSelection {
  const { options, source, rowInventory } = input;
  const enabled = computed(
    () =>
      toValue(options().selectable) === true ||
      options().selectedIds !== undefined ||
      options().onSelectionChange !== undefined
  );
  const made = useRowSelection<TRow>(
    () => ({
      enabled,
      rows: rowInventory().visibleRows,
      rowKey: options().selectionGetId ?? options().rowKey,
      selectedIds: options().selectedIds,
      // Read once, as the selection is made: the option fields change one after
      // another, and this one may not have its turn yet.
      get defaultSelectedIds() {
        return input.defaultSelectedIds();
      },
      onSelectionChange: options().onSelectionChange,
      labels: options().labels,
      acrossPages: sourceCapabilities(source()).selectAcrossPages,
    }),
    input.active
  );
  const selection = computed(() => (enabled.value ? made : undefined));
  // What the table draws names its rows by their keys.
  const byRowKey = computed(() =>
    options().selectionGetId ? options().selectionByRowKey : undefined
  );
  const rowSelection = computed(() => {
    const current = selection.value;
    if (!current || !byRowKey.value) return current;
    return byRowKey.value(current, () => ({
      rows: [
        ...(source().allFilteredRows ?? source().rows),
        ...rowInventory().loadedRows,
        ...rowInventory().visibleRows,
      ],
      rowKey: options().rowKey,
      getId: options().selectionGetId ?? options().rowKey,
    }));
  });
  watch(
    () => ({
      key: selectionResetKey(source()),
      selectedIds: toValue(options().selectedIds),
    }),
    (current, previous) => {
      if (current.key === previous.key) return;
      // An explicit host selection arriving with a restored query owns that
      // scope. Ordinary query edits keep the same controlled value until reset.
      if (
        current.selectedIds !== undefined &&
        current.selectedIds !== previous.selectedIds
      )
        return;
      // Query changes start a new selection scope; page and sort changes do not.
      if (made.selectedCount.value > 0 || made.allMatching.value) made.clear();
    },
    { flush: "post" }
  );
  return { selection, rowSelection };
}

/** The code a table selects rows with. */
export const SELECTION_PARTS = {
  use: useTableSelection,
  live: withLiveSelection,
} as const;

/** See {@link SELECTION_PARTS}. */
export type SelectionParts = typeof SELECTION_PARTS;
