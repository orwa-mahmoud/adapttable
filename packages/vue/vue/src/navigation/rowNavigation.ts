/**
 * How a table's rows and headers draw with cell navigation or find on: the
 * focused cell, the selected range, the matches and the fill handle.
 *
 * It is published with the grid's focus and with the find state, so a table
 * that composes neither never loads it.
 */
import {
  COLUMN_SELECT,
  columnSelectLabel,
  type FeatureStateKey,
  type FindInTableState,
  type GridFocusState,
  rowPositions,
} from "@adapttable/core/binding";
import { computed, type ComputedRef, watch } from "vue";

import { keptAttrs, mergeVueAttrs, sameAttrs } from "../attrs";
import { renderFeatureSlot } from "../features/tableFeature";
import { pairedStateKey } from "../featureState";
import type { RowNavigation, RowPartInput } from "../layout/modelChannels";
import type { TableCellModel } from "../layout/tableModels";
import { withRowFields } from "../rows/liveRowState";
import {
  FILL_HANDLE_CONTROL,
  FIND_STATE,
  findNavigationKey,
  GRID_FOCUS_STATE,
  gridNavigationKey,
} from "./contracts";

/**
 * Whether two navigation cell lists draw the same: each cell's own fields are
 * the same, its attributes have the same entries, and it has a fill handle in
 * both or neither (the handle reads the current focus when drawn).
 */
function sameNavigationCells<TRow>(
  previous: readonly TableCellModel<TRow>[],
  next: readonly TableCellModel<TRow>[]
): boolean {
  return (
    previous.length === next.length &&
    next.every((cell, index) => {
      const before = previous[index]!;
      return (
        cell.key === before.key &&
        cell.context === before.context &&
        cell.render === before.render &&
        (cell.addon === undefined) === (before.addon === undefined) &&
        sameAttrs(before.attrs, cell.attrs)
      );
    })
  );
}

/** Each key's position, kept so its reader is told only when it changes. */
function keptPositions<T>(read: (key: string) => T): {
  readonly at: (key: string) => T;
  /** Forget every key that is not among these. */
  readonly keep: (keys: ReadonlySet<string>) => void;
} {
  const kept = new Map<string, ComputedRef<T>>();
  return {
    at: (key) => {
      let position = kept.get(key);
      if (!position) {
        position = computed(() => read(key));
        kept.set(key, position);
      }
      return position.value;
    },
    keep: (keys) => {
      for (const key of kept.keys()) if (!keys.has(key)) kept.delete(key);
    },
  };
}

/**
 * The focus and matches a row shows are read when the row is drawn, and kept
 * while they are the same, so a focus move redraws the rows it moves between.
 */
function createRowNavigation<TRow>(
  input: RowPartInput<TRow>
): RowNavigation<TRow> {
  const { state, table } = input;
  const gridFocus = state.get(GRID_FOCUS_STATE);
  const find = state.get(FIND_STATE);
  const bodyRowPositions = computed(() =>
    rowPositions(input.bodyRows(), (row) => row.key)
  );
  const bodyColumnPositions = computed(
    () =>
      new Map(table.columns.value.map((column, index) => [column.key, index]))
  );
  // The positions map is rebuilt with every row change, while each row's own
  // position usually stays the same.
  const rows = keptPositions((key) => bodyRowPositions.value.find(key));
  const columns = keptPositions(
    (key) => bodyColumnPositions.value.get(key) ?? -1
  );
  // A row that leaves the drawn rows leaves its position behind.
  watch(input.visibleRows, (visible) => {
    rows.keep(new Set(visible.map(table.rowKey)));
  });
  const navigationCell = (
    cell: TableCellModel<TRow>,
    rowIndex: number,
    absolute: number,
    handleColumn: ComputedRef<number | undefined>
  ): TableCellModel<TRow> => {
    const col = columns.at(cell.key);
    const key = `${absolute}:${col}`;
    const search = find.value;
    const current = search?.current;
    const marks = search?.open
      ? {
          "data-cell-match": search.matchKeys.has(key) ? "" : undefined,
          "data-cell-match-current":
            current?.row === absolute && current.col === col ? "" : undefined,
        }
      : {};
    const attrs = mergeVueAttrs(cell.attrs, {
      ...gridFocus.value?.getCellProps({ row: absolute, col }),
      ...marks,
    });
    return {
      ...cell,
      attrs,
      addon: gridFocus.value?.enabled
        ? (className?: string) =>
            // The focus is read for the cell with the handle alone: read for
            // each cell, it would draw every row again as it moves.
            handleColumn.value === col
              ? renderFeatureSlot(FILL_HANDLE_CONTROL, input.rowFills(), {
                  focus: gridFocus.value!,
                  windowIndex: rowIndex,
                  firstRowIndex: table.windowStart.value,
                  col,
                  className,
                })
              : null
        : undefined,
    };
  };
  return {
    decorate: (row) => {
      const rowIndex = rows.at(row.key);
      if (rowIndex === undefined) return row;
      const absolute = table.windowStart.value + rowIndex;
      const attrs = keptAttrs(() =>
        mergeVueAttrs(row.attrs, gridFocus.value?.getRowProps(absolute) ?? {})
      );
      /** The column of the fill handle while it is in this row. */
      const handleColumn = computed(() => {
        const handle = gridFocus.value?.fillHandleCell;
        return handle?.row === absolute ? handle.col : undefined;
      });
      const cells = computed<readonly TableCellModel<TRow>[]>((previous) => {
        const next = row.cells.map((cell) =>
          navigationCell(cell, rowIndex, absolute, handleColumn)
        );
        return previous && sameNavigationCells(previous, next)
          ? previous
          : next;
      });
      return withRowFields(
        row,
        {},
        { attrs: () => attrs.value, cells: () => cells.value }
      );
    },
    header: (header) => {
      const grid = gridFocus.value;
      if (!grid) return header;
      const col = bodyColumnPositions.value.get(header.key) ?? -1;
      return {
        ...header,
        attrs: mergeVueAttrs(
          header.attrs,
          grid.getColumnHeaderProps(col, { sortable: header.column.sortable })
        ),
        selection: grid.columnCheckbox
          ? (className) =>
              renderFeatureSlot(COLUMN_SELECT, input.fills(), {
                label: columnSelectLabel(table.labels.value.selectColumn, {
                  key: header.key,
                  header: header.context.label,
                }),
                checked: gridFocus.value?.isColumnSelected(col) ?? false,
                onToggle: () => gridFocus.value?.toggleColumn(col),
                className,
              })
          : undefined,
      };
    },
  };
}

/**
 * The grid's focus. Publishing it publishes what draws the rows with it too,
 * whether the binding's own feature or a host's does.
 */
export const GRID_FOCUS_MODEL: FeatureStateKey<GridFocusState> =
  /*#__PURE__*/ pairedStateKey(
    GRID_FOCUS_STATE,
    /*#__PURE__*/ gridNavigationKey<unknown>(),
    createRowNavigation
  );
/** The find state, published with what marks the matches in the rows. */
export const FIND_MODEL: FeatureStateKey<FindInTableState> =
  /*#__PURE__*/ pairedStateKey(
    FIND_STATE,
    /*#__PURE__*/ findNavigationKey<unknown>(),
    createRowNavigation
  );
