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
  rowReorderDropCellStyle,
  sortIndexOf,
  sortLevelOf,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type CSSProperties,
  normalizeStyle,
  type VNodeChild,
} from "vue";

import { type Attrs, keptAttrs, mergeVueAttrs, toVueAttrs } from "../attrs";
import type { CellContext, ColumnDef, HeaderContext } from "../columnDef";
import type {
  GroupRowModel,
  RowDetailModel,
  TreeCellModel,
} from "../hierarchy/models";
import { keptByRow } from "../rows/keptByRow";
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
  /** One card on a line whatever the width: the list of a tree. */
  readonly oneCardPerLine?: boolean;
}
/**
 * A value built the first time it is read and current after that.
 *
 * A row model is created for every row of the table, but a windowed body
 * renders only the rows on screen. Building each row's cells — a value and
 * attributes per column — on first read means a large dataset builds cells for
 * the rows that are drawn, not for every row. The value is a computed, so a
 * host accessor or layout change still reaches the rows that were read.
 *
 * @param build - Builds the value.
 * @param track - The computed to hold it in; `keptAttrs` for attributes.
 */
export function lazily<T>(
  build: () => T,
  track: (build: () => T) => ComputedRef<T> = computed
): () => T {
  let value: ComputedRef<T> | undefined;
  return () => {
    value ??= track(build);
    return value.value;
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
/** A row model whose attributes, checkbox and cells are read when it is drawn. */
function lazyRow<TRow>(
  key: string,
  row: TRow,
  index: number,
  attrs: ComputedRef<Attrs>,
  checkboxAttrs: () => SelectionCheckboxAttrs | undefined,
  cells: () => readonly TableCellModel<TRow>[]
): TableRowModel<TRow> {
  return {
    key,
    row,
    index,
    get attrs() {
      return attrs.value;
    },
    get checkboxAttrs() {
      return checkboxAttrs();
    },
    get cells() {
      return cells();
    },
  };
}

/**
 * A desktop row's model, kept while its row object, id and position are
 * unchanged: a change to other rows' data, or a recompute of the table model,
 * hands an unchanged row the same model, so it does not redraw. What the row
 * draws from the table's state (attributes, checkbox, cells) is read when the
 * row is drawn, through the current selection, so a kept model stays current.
 */
function keptRowModels<TRow>(
  table: UseDataTableResult<TRow>,
  selection: () => RowSelection | undefined
): (row: TRow, index?: number) => TableRowModel<TRow> {
  return keptByRow(
    (row, index) => {
      const key = table.rowKey(row);
      const checkbox = keptAttrs(() => selection()?.rowCheckboxAttrs(key));
      return lazyRow(
        key,
        row,
        index,
        keptAttrs(() => table.rowAttrs(row, index, {})),
        () => checkbox.value,
        lazily(() => desktopCells(table, row, index))
      );
    },
    (row) => table.rowKey(row)
  );
}

/** The edge a dragged row would drop at, on the row under it. */
type DropEdge = Parameters<typeof rowReorderDropCellStyle>[0];

/**
 * A body cell's attributes with its row's drop line, while a dragged row is
 * over that row; any other row's cell keeps the attributes it has. The line
 * sits on the cell because a cell with a background covers its row's.
 *
 * @param row - The row the cell is in.
 * @param attrs - The cell's attributes.
 * @returns The attributes to draw.
 */
export function dropEdgeCellAttrs(
  row: Pick<TableRowModel<unknown>, "attrs"> | undefined,
  attrs: Attrs
): Attrs {
  const line = rowReorderDropCellStyle(row?.attrs["data-drop"] as DropEdge);
  if (!line) return attrs;
  const own = normalizeStyle(attrs.style) as CSSProperties | undefined;
  return {
    ...attrs,
    style: {
      ...own,
      boxShadow: [line.boxShadow, own?.boxShadow].filter(Boolean).join(", "),
    },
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
 * @param row - The body row the cell is in, whose drop line it draws.
 *
 * @public
 */
export function railCellAttrs<TRow>(
  model: Pick<DesktopTableModel<TRow>, "railAttrs">,
  rail: TableRail,
  header: boolean,
  attrs: Attrs,
  row?: Pick<TableRowModel<TRow>, "attrs">
): Record<string, unknown> {
  return dropEdgeCellAttrs(
    row,
    mergeVueAttrs(model.railAttrs?.(rail, header) ?? {}, attrs)
  );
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
/**
 * A card's model, kept with the desktop row's it is made from: a card redraws
 * for its own row, as the row does.
 */
function keptCardModels<TRow>(
  table: UseDataTableResult<TRow>
): (row: TableRowModel<TRow>, index?: number) => TableRowModel<TRow> {
  return keptByRow((row, index) =>
    lazyRow(
      row.key,
      row.row,
      index,
      keptAttrs(() => ({
        ...table.cardAttrs(row.row, index, {}),
        role: "listitem",
      })),
      () => row.checkboxAttrs,
      lazily(() => cardCells(row))
    )
  );
}
export function useMobileCardsModel<TRow>(
  table: UseDataTableResult<TRow>,
  desktop: ComputedRef<DesktopTableModel<TRow>>
): ComputedRef<MobileCardsModel<TRow>> {
  const cardModel = keptCardModels(table);
  return computed(() => ({
    attrs: {
      ...table.tableAttrs(),
      role: "list",
      "aria-rowcount": undefined,
      "aria-colcount": undefined,
      "data-adapttable-part": "cards",
    },
    rows: desktop.value.rows.map(cardModel),
  }));
}
export { renderCell, renderHeader } from "../columnDef";
