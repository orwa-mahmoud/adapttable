/** Optional factories adapt shared controllers; the shell projects their models. */
import {
  selectionStats as computeSelectionStats,
  type TableSource,
} from "@adapttable/core";
import {
  cellNavigationChannels,
  COLUMN_SELECT,
  coreCellNavigation,
  coreColumnSelectionCheckbox,
  coreFindInTable,
  coreSelectionStats,
  coreStatusBar,
  createFindFocus,
  FIND_BAR,
  slotRender,
  STATUS_BAR,
} from "@adapttable/core/binding";
import { beginCellEdit } from "@adapttable/core/editing";
import type { FeatureMountContext, StaticTableFeature } from "@adapttable/vue";
import { computed, toValue, watch } from "vue";

import { toolbarEntry } from "../features/toolbarEntries";
import { editHistoryModelKey, editingStateKey } from "../layout/modelChannels";
import { selectingFeature } from "../selection/selectionFeature";
import {
  type CellNavigationOptions,
  FILL_HANDLE_CONTROL,
  FIND_BUTTON,
  FIND_STATE,
  GRID_ANNOUNCER,
  GRID_FOCUS_STATE,
  SELECTION_STATS_MODEL,
} from "./contracts";
import { GridFocusAnnouncer } from "./navigationChrome";
import { FIND_MODEL, GRID_FOCUS_MODEL } from "./rowNavigation";
import { STATUS_FIGURES_OPTION } from "./statusFigures";
import { useFindInTable } from "./useFindInTable";
import { useGridFocus } from "./useGridFocus";
/**
 * How many rows the grid spans. A page of a longer list counts the whole list.
 * Otherwise the last row is the last one drawn: the rows of a closed group or
 * branch have no place in the grid.
 */
function reachableRows<TRow>(source: TableSource<TRow>, drawn: number): number {
  return source.total > source.rows.length
    ? Math.max(source.total, drawn)
    : drawn;
}
function useNavigationMount<TRow>(context: FeatureMountContext<TRow>): void {
  const history = context.state.get(editHistoryModelKey<TRow>());
  const editing = context.state.get(editingStateKey<TRow>());
  const find = context.state.get(FIND_STATE);
  const rows = computed(() =>
    (context.bodyRows?.value ?? []).map((row) => row.row)
  );
  const grid = useGridFocus(
    () => {
      const host = context.options.value;
      const table = context.table;
      return {
        enabled: !table.isMobile.value,
        rows: rows.value,
        columns: table.columns.value,
        columnsWindowed: host.virtualizeColumns === true,
        rowCount: reachableRows(
          context.source.value,
          table.windowStart.value + rows.value.length
        ),
        firstRowIndex: table.windowStart.value,
        getRowId: table.rowKey,
        dir: table.dir.value,
        labels: table.labels.value,
        headerCheckbox: host.columnSelectionCheckbox === true,
        scrollToRow: context.scrollToRow,
        scrollToColumn: context.scrollToColumn,
        ...cellNavigationChannels({
          rows: rows.value,
          columns: table.columns.value,
          firstRowIndex: table.windowStart.value,
          pinOffset: table.layout.value.pinOffset,
          host,
          record: history.value?.record ?? (() => undefined),
          undo: () => history.value?.undo() ?? 0,
          redo: () => history.value?.redo() ?? 0,
        }),
        isCoveredCell: (cell) => {
          const row =
            context.bodyRows?.value[cell.row - table.windowStart.value];
          const column = table.columns.value[cell.col];
          return (
            !row ||
            !column ||
            !row.cells.some((item) => item.key === column.key)
          );
        },
        onActivate: (cell) => {
          const row = rows.value[cell.row - table.windowStart.value];
          const column = table.columns.value[cell.col];
          if (row !== undefined && column && editing.value)
            beginCellEdit(editing.value.state, row, column, table.rowKey);
        },
        onCut: host.onCellCut,
        reportRange: host.onCellRangeChange,
        onFind: find.value?.openBar,
        matchKeys: find.value?.open ? find.value.matchKeys : undefined,
        currentMatch: find.value?.current,
      };
    },
    { active: context.active }
  );
  watch(grid, (value) => context.state.set(GRID_FOCUS_MODEL, value), {
    immediate: true,
    flush: "sync",
  });
  const followFind = createFindFocus();
  watch(
    [() => find.value, context.root, context.active],
    ([state, root, active]) => {
      if (state && root && active) followFind(state, grid.value);
    },
    { flush: "post" }
  );
}
export function cellNavigation<TRow = unknown>(
  options: CellNavigationOptions<TRow> = {}
): StaticTableFeature {
  return {
    ...coreCellNavigation(options),
    mount: useNavigationMount,
    requiredSlots: [FILL_HANDLE_CONTROL],
    renders: [slotRender(GRID_ANNOUNCER, GridFocusAnnouncer)],
  };
}
export function columnSelectionCheckbox(): StaticTableFeature {
  return {
    ...selectingFeature(coreColumnSelectionCheckbox()),
    requiredSlots: [COLUMN_SELECT],
  };
}
function useFindMount<TRow>(context: FeatureMountContext<TRow>): void {
  // The find box keeps the reader's focus while it walks, so find brings the
  // match into view with cell navigation on as well.
  const find = useFindInTable(
    () => ({
      rows: (context.bodyRows?.value ?? []).map((row) => row.row),
      columns: context.table.columns.value,
      firstRowIndex: context.table.windowStart.value,
      urlAdapter: context.urlAdapter.value,
      urlKey: toValue(context.options.value.urlKey),
      root: context.root.value,
      scrollToRow: context.scrollToRow,
      scrollToColumn: context.scrollToColumn,
    }),
    { active: context.active }
  );
  context.registerViewStateFlush(find.flush);
  watch(find.state, (value) => context.state.set(FIND_MODEL, value), {
    immediate: true,
    flush: "sync",
  });
}
export function findInTable(): StaticTableFeature {
  return {
    ...coreFindInTable(),
    mount: useFindMount,
    renders: [
      toolbarEntry((entry) => {
        const openBar = entry.read(FIND_STATE)?.openBar;
        return openBar
          ? entry.draw(FIND_BUTTON, {
              label: entry.presentation.labels.findInTable,
              onClick: openBar,
              className: entry.presentation.classNames?.findButton,
            })
          : null;
      }),
    ],
    requiredSlots: [FIND_BAR],
  };
}
function mountStats<TRow>(context: FeatureMountContext<TRow>): void {
  const grid = context.state.get(GRID_FOCUS_STATE);
  watch(
    () =>
      computeSelectionStats({
        enabled: true,
        range: grid.value?.range ?? null,
        rows: (context.bodyRows?.value ?? []).map((row) => row.row),
        columns: context.table.columns.value,
        firstRowIndex: context.table.windowStart.value,
      }),
    (stats) => context.state.set(SELECTION_STATS_MODEL, stats),
    { immediate: true, flush: "sync" }
  );
}
/** A feature with a status strip: `base`, bringing what the strip prints. */
function withStatusFigures(base: StaticTableFeature): StaticTableFeature {
  return {
    ...base,
    apply: (input) => ({ ...base.apply?.(input), ...STATUS_FIGURES_OPTION }),
  };
}
export function selectionStats(): StaticTableFeature {
  return {
    ...withStatusFigures(selectingFeature(coreSelectionStats())),
    mount: mountStats,
    requiredSlots: [STATUS_BAR],
  };
}
export function statusBar(): StaticTableFeature {
  return {
    ...withStatusFigures(coreStatusBar()),
    requiredSlots: [STATUS_BAR],
  };
}
export type { CellNavigationOptions };
export type { CellRange } from "@adapttable/core";
