/** The same semantic models drive every Vue kit's desktop and card layouts. */
import {
  type ChromeBodySlot,
  type ChromeExtraSlot,
  type ChromeGroupSlot,
  type ColumnGroupToggleProps,
  columnHeaderControllerFor,
  type CssProperties,
  desktopTableStyle,
  type HeaderGroupCell,
  type HtmlGroupedHeaderCell,
  sortIndexOf,
  sortLevelOf,
} from "@adapttable/core/binding";
import { computed, type ComputedRef, type VNodeChild } from "vue";

import {
  type Attrs,
  isKeyable,
  keptAttrs,
  mergeVueAttrs,
  toVueAttrs,
} from "../attrs";
import type { CellContext, ColumnDef, HeaderContext } from "../columnDef";
import type {
  GroupRowModel,
  RowDetailModel,
  TreeCellModel,
} from "../hierarchy/models";
import type { SelectionCheckboxAttrs } from "../selection/checkboxControl";
import type { RowSelection } from "../selection/selection";
import type { TableRail, UseDataTableResult } from "../useDataTable";
import type { RowActionControl } from "./modelChannels";
import type { TableSummaryModel } from "./tableSummaryModel";
export type TableBodySlot<TRow> = (
  | Exclude<
      ChromeBodySlot<TRow, TableRowModel<TRow>, VNodeChild, CssProperties>,
      ChromeExtraSlot<VNodeChild, CssProperties> | ChromeGroupSlot<TRow>
    >
  | (ChromeGroupSlot<TRow> & { readonly model?: GroupRowModel<TRow> })
  | (ChromeExtraSlot<VNodeChild, CssProperties> & {
      readonly coveredSlots?: ReadonlySet<number>;
    })
) & { readonly attrs?: Attrs };
export interface TableCellModel<TRow> {
  readonly key: string;
  readonly attrs: Attrs;
  readonly context: CellContext<TRow>;
  readonly render?: (display: VNodeChild) => VNodeChild;
  readonly tree?: TreeCellModel<TRow>;
  readonly addon?: (className?: string) => VNodeChild;
}
export interface TableRowModel<TRow> {
  readonly key: string;
  readonly row: TRow;
  readonly summary?: boolean;
  readonly reorder?: (mobile: boolean) => VNodeChild;
  readonly detail?: RowDetailModel;
  readonly expandCellAttrs?: Attrs;
  readonly actionControls?: readonly RowActionControl<TRow>[];
  readonly editActions?: () => VNodeChild;
  readonly index: number;
  readonly attrs: Attrs;
  readonly checkboxAttrs?: SelectionCheckboxAttrs;
  readonly cells: readonly TableCellModel<TRow>[];
}
export interface TableHeaderModel<TRow> {
  readonly key: string;
  readonly column: ColumnDef<TRow>;
  readonly attrs: Attrs;
  readonly sortAttrs?: Attrs;
  readonly resizeAttrs?: Attrs;
  readonly selection?: (className?: string) => VNodeChild;
  readonly rename?: (
    content: VNodeChild,
    classNames?: Readonly<Record<string, string | undefined>>
  ) => VNodeChild;
  readonly filter?: (className?: string) => VNodeChild;
  readonly context: HeaderContext<TRow>;
}
export interface DesktopTableModel<TRow> {
  readonly summary?: TableSummaryModel<TRow>;
  readonly attrs: Attrs;
  readonly headerRowAttrs: Attrs;
  readonly headers: readonly TableHeaderModel<TRow>[];
  readonly rows: readonly TableRowModel<TRow>[];
  readonly bodySlots?: readonly TableBodySlot<TRow>[];
  readonly headerCheckboxAttrs?: SelectionCheckboxAttrs;
  readonly columnCount: number;
  readonly actionsLabel?: string;
  readonly reorderLabel?: string;
  readonly expandLabel?: string;
  /** A rail cell's pin attributes; see `UseDataTableResult.railAttrs`. */
  readonly railAttrs?: (rail: TableRail, header: boolean) => Attrs;
  readonly columnSpacers?: { readonly start: number; readonly end: number };
  readonly groupToggleProps: (
    cell: HeaderGroupCell
  ) => ColumnGroupToggleProps | undefined;
  readonly headerPlan: HtmlGroupedHeaderCell[][] | null;
}
export interface MobileCardsModel<TRow> {
  readonly summary?: TableSummaryModel<TRow>;
  readonly attrs: Attrs;
  readonly rows: readonly TableRowModel<TRow>[];
  readonly bodySlots?: readonly TableBodySlot<TRow>[];
}
/**
 * A row's cells, built the first time they are read and current after that.
 *
 * A row model is created for every row of the table, but a windowed body
 * renders only the rows on screen. Building each row's cells — a value and
 * attributes per column — on first read means a large dataset builds cells for
 * the rows that are drawn, not for every row. The cells are a computed, so a
 * host accessor or layout change still reaches the rows that were read.
 */
export function lazyCells<TRow>(
  build: () => readonly TableCellModel<TRow>[]
): () => readonly TableCellModel<TRow>[] {
  let cells: ComputedRef<readonly TableCellModel<TRow>[]> | undefined;
  return () => {
    cells ??= computed(build);
    return cells.value;
  };
}

/** Each table's columns' cell attributes, by the column they are for. */
const COLUMN_CELL_ATTRS = new WeakMap<
  object,
  WeakMap<object, ComputedRef<Attrs>>
>();

/**
 * A body cell's attributes for this column: one object for every cell of the
 * column, replaced when a width, a pin or an alignment changes. A table of n
 * rows converts a column's attributes once, not n times. Never write to it;
 * `table.cellAttrs` builds an object of the caller's own.
 */
export function columnCellAttrs<TRow>(
  table: Pick<UseDataTableResult<TRow>, "cellAttrs">,
  column: ColumnDef<TRow>
): Attrs {
  let columns = COLUMN_CELL_ATTRS.get(table);
  if (!columns) {
    columns = new WeakMap();
    COLUMN_CELL_ATTRS.set(table, columns);
  }
  let kept = columns.get(column);
  if (!kept) {
    kept = keptAttrs(() => table.cellAttrs(column));
    columns.set(column, kept);
  }
  return kept.value;
}

/** One desktop row's cells: each column's value and cell attributes. */
function desktopCells<TRow>(
  table: UseDataTableResult<TRow>,
  row: TRow,
  index: number
): readonly TableCellModel<TRow>[] {
  return table.columns.value.map((column) => {
    const shared = columnCellAttrs(table, column);
    return {
      key: column.key,
      // Every cell of a column holds the column's own attributes object; a
      // changed cell gets one of its own, with its mark.
      attrs: table.isCellFlashing(row, column.key)
        ? { ...shared, "data-flash": "" }
        : shared,
      context: {
        row,
        rowIndex: index,
        column,
        value: table.cellValue(column, row),
      },
    };
  });
}

/** A card's cells: the desktop row's, addressed by column key. */
function cardCells<TRow>(
  row: TableRowModel<TRow>
): readonly TableCellModel<TRow>[] {
  return row.cells.map((cell) => ({
    ...cell,
    attrs: {
      "data-column-key": cell.key,
      "data-flash": cell.attrs["data-flash"],
    },
  }));
}
/**
 * A desktop row's model, kept while its row object and position are
 * unchanged: a change to other rows' data, or a recompute of the table model,
 * hands an unchanged row the same model, so it does not redraw. What the row
 * draws from the table's state (attributes, checkbox, cells) is read when the
 * row is drawn, through the current selection, so a kept model stays current.
 */
function keptRowModels<TRow>(
  table: UseDataTableResult<TRow>,
  selection: () => RowSelection | undefined
): (row: TRow, index: number) => TableRowModel<TRow> {
  const kept = new WeakMap<
    object,
    { readonly index: number; readonly model: TableRowModel<TRow> }
  >();
  const build = (row: TRow, index: number): TableRowModel<TRow> => {
    const key = table.rowKey(row);
    const cells = lazyCells(() => desktopCells(table, row, index));
    const attrs = keptAttrs(() => table.rowAttrs(row, index, {}));
    const checkboxAttrs = keptAttrs(() => selection()?.rowCheckboxAttrs(key));
    return {
      key,
      row,
      index,
      get attrs() {
        return attrs.value;
      },
      get checkboxAttrs() {
        return checkboxAttrs.value;
      },
      get cells() {
        return cells();
      },
    };
  };
  return (row, index) => {
    if (!isKeyable(row)) return build(row, index);
    const previous = kept.get(row);
    if (previous?.index === index) return previous.model;
    const model = build(row, index);
    kept.set(row, { index, model });
    return model;
  };
}

/**
 * A rail cell's attributes: the table's pin attributes for that rail under
 * the kit's own. Every kit draws its rails through this, so a pinned column
 * sits past them.
 *
 * @param model - The desktop table model.
 * @param rail - Which rail.
 * @param header - Whether the cell is in the header.
 * @param attrs - The kit's attributes for the cell.
 *
 * @public
 */
export function railCellAttrs<TRow>(
  model: Pick<DesktopTableModel<TRow>, "railAttrs">,
  rail: TableRail,
  header: boolean,
  attrs: Attrs
): Record<string, unknown> {
  return mergeVueAttrs(model.railAttrs?.(rail, header) ?? {}, attrs);
}

export function useDesktopTableModel<TRow>(
  table: UseDataTableResult<TRow>,
  selection?: () => RowSelection | undefined,
  fitColumns?: () => boolean,
  expandLabel?: () => string | undefined
): ComputedRef<DesktopTableModel<TRow>> {
  const rowModel = keptRowModels(table, () => selection?.());
  return computed(() => {
    const selected = selection?.();
    const expansion = expandLabel?.();
    const headers = table.columns.value.map((column) => {
      const source = table.source.value;
      const sortLevel = sortLevelOf(source.sortLevels, column.key);
      const controller = columnHeaderControllerFor(column, {
        sortDir: sortLevel?.dir,
        sortIndex: sortIndexOf(source.sortLevels, column.key),
        toggleSort: (event) => table.toggleSort(column.key, event),
      });
      return {
        key: column.key,
        column,
        attrs: table.headerCellAttrs(column),
        sortAttrs: column.sortable ? table.sortButtonAttrs(column) : undefined,
        context: {
          column,
          label:
            typeof controller.label === "string"
              ? controller.label
              : column.key,
          sortDir: controller.sortDir,
          sortIndex: controller.sortIndex,
          toggleSort: controller.toggleSort,
        },
      };
    });
    return {
      attrs: toVueAttrs({
        ...table.tableAttrs(),
        style: desktopTableStyle(table.columns.value, {
          columnWidths: table.columnWidths.value,
          extraMinWidth: table.railWidth.value,
          fitColumns: fitColumns?.(),
        }),
      }),
      headerRowAttrs: table.headerRowAttrs(),
      headers,
      headerPlan: table.headerPlan.value,
      groupToggleProps: (cell) =>
        cell.collapsible && cell.id !== null
          ? {
              cell,
              labels: table.labels.value,
              onToggle: table.layout.value.toggleColumnGroup,
            }
          : undefined,
      headerCheckboxAttrs: selected?.headerCheckboxAttrs(),
      expandLabel: expansion,
      railAttrs: table.railAttrs,
      columnCount: headers.length + (selected ? 1 : 0) + (expansion ? 1 : 0),
      rows: table.rows.value.map((row, index) => rowModel(row, index)),
    };
  });
}
export function useMobileCardsModel<TRow>(
  table: UseDataTableResult<TRow>,
  desktop: ComputedRef<DesktopTableModel<TRow>>
): ComputedRef<MobileCardsModel<TRow>> {
  return computed(() => ({
    attrs: {
      ...table.tableAttrs(),
      role: "list",
      "aria-rowcount": undefined,
      "aria-colcount": undefined,
      "data-adapttable-part": "cards",
    },
    rows: desktop.value.rows.map((row) => {
      const cells = lazyCells(() => cardCells(row));
      return {
        key: row.key,
        row: row.row,
        index: row.index,
        checkboxAttrs: row.checkboxAttrs,
        attrs: { ...table.cardAttrs(row.row, row.index, {}), role: "listitem" },
        get cells() {
          return cells();
        },
      };
    }),
  }));
}
export { renderCell, renderHeader } from "../columnDef";
