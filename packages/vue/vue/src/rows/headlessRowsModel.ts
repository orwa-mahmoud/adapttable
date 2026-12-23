/** Optional body assembly shared by data-row features, never adapter orchestration. */
import {
  type CellSpanAppearance,
  type CssProperties,
  type ExtraRow as NeutralExtraRow,
  type GetCellSpan,
  type PinnedRows,
  pinnedSummaryPart,
  resolvePinnedRows,
  type RowHeight,
  type RowStyle,
} from "@adapttable/core";
import {
  type AssemblyFns,
  type BodyCell,
  cellSpanMark,
  desktopBodySlots,
  type DesktopRowWiringArgs,
  LINE_START_STYLE,
  mergedCellStyle,
  partitionPinnedRows,
  pinnedRowCellStyle,
  pinnedRowPart,
  resolveAssembly,
  resolveCellSpan,
  resolveRowHeight,
  resolveRowStyle,
  rowPositions,
  treeTableAria,
} from "@adapttable/core/binding";
import { computed, toValue, type VNodeChild } from "vue";

import { type Attrs, mergeVueAttrs, toVueAttrs } from "../attrs";
import type { ColumnDef } from "../columnDef";
import {
  hierarchyCell,
  hierarchyDetail,
  hierarchyRowAttrs,
} from "../hierarchy/rowControls";
import { tableRowInventory } from "../hierarchy/rowInventory";
import type {
  TableBodyProjection,
  TableBodyProjectionInput,
} from "../layout/modelChannels";
import {
  columnCellAttrs,
  lazyCells,
  type TableBodySlot,
  type TableCellModel,
  type TableRowModel,
} from "../layout/tableModels";
import type { ExtraRow } from "./extraRows";
export interface HeadlessRowsOptions<TRow> {
  readonly getCellSpan?: GetCellSpan<TRow>;
  readonly cellSpanAppearance?: CellSpanAppearance;
  readonly extraRows?: readonly ExtraRow[];
  readonly pinnedRows?: PinnedRows<TRow>;
  readonly rowClassName?: (row: TRow, index: number) => string | undefined;
  readonly rowStyle?: RowStyle<TRow>;
  readonly rowHeight?: RowHeight<TRow>;
  readonly rowPinOffset?: number;
  /**
   * Full row assembly from the features that need it (`cellSpan`,
   * `extraRows`); without them the lean assembly draws one cell per column.
   */
  readonly assembly?: Partial<AssemblyFns<TRow>>;
}
/**
 * Whether a projected row has a cell spanning more than one row, known from
 * the body geometry without building the row's cells.
 */
const ROW_SPANS = new WeakMap<object, boolean>();

/** Whether this projected row has a cell spanning rows, if the projection knows. */
export function projectedRowSpans(row: object): boolean | undefined {
  return ROW_SPANS.get(row);
}

/**
 * Whether a projected row stays out of the scrolled window — a pinned row or a
 * pinned summary — known without building the row's attributes.
 */
const ROW_PINNED = new WeakMap<object, boolean>();

/** Whether this projected row is pinned, if the projection knows. */
export function projectedRowPinned(row: object): boolean | undefined {
  return ROW_PINNED.get(row);
}

/** Whether a projected card's detail is open, read without building the detail. */
const ROW_OPEN = new WeakMap<object, () => boolean>();

/**
 * Whether this projected card's detail is open, or `undefined` when the card
 * was not built by this projection.
 */
export function projectedRowOpen(row: object): boolean | undefined {
  return ROW_OPEN.get(row)?.();
}

/** A projected row's explicit height (`rowHeight`), read without its attributes. */
const ROW_HEIGHT = new WeakMap<object, () => number | undefined>();

/**
 * A projected row's explicit height, `null` when it has none, or `undefined`
 * when the row was not built by this projection.
 */
export function projectedRowHeight(row: object): number | null | undefined {
  const height = ROW_HEIGHT.get(row);
  return height === undefined ? undefined : (height() ?? null);
}

/**
 * A column's cell attributes with the span of one that an assembled body
 * states on every cell, by the column's attributes object and by whether the
 * cell is a tree's grid cell.
 */
const UNSPANNED: readonly [WeakMap<Attrs, Attrs>, WeakMap<Attrs, Attrs>] = [
  new WeakMap(),
  new WeakMap(),
];

/** The one attributes object for a column's unspanned cells. */
function unspannedCellAttrs(shared: Attrs, gridcell: boolean): Attrs {
  const known = UNSPANNED[gridcell ? 1 : 0];
  let attrs = known.get(shared);
  if (!attrs) {
    attrs = {
      ...shared,
      colspan: 1,
      rowspan: 1,
      ...(gridcell ? { role: "gridcell" } : {}),
    };
    known.set(shared, attrs);
  }
  return attrs;
}

/** A row-key reader that reads each row's key once. */
function keyCache<TRow>(rowKey: (row: TRow) => string): (row: TRow) => string {
  const keys = new Map<TRow, string>();
  return (row) => {
    let key = keys.get(row);
    if (key === undefined) {
      key = rowKey(row);
      keys.set(row, key);
    }
    return key;
  };
}

/** A value built on its first read and kept. */
function once<T>(build: () => T): () => T {
  let built = false;
  let value: T | undefined;
  return () => {
    if (!built) {
      value = build();
      built = true;
    }
    return value as T;
  };
}

/** A body slot keeps native-to-Vue content without rendering controls. @public */
export type HeadlessBodySlot<TRow> = TableBodySlot<TRow>;
/** Geometry, extras and presentation use the existing neutral body assembler. @public */
export function projectHeadlessRows<TRow>(
  input: TableBodyProjectionInput<TRow>
): TableBodyProjection<TRow> {
  // `input.mobile` is read where cards are drawn: reading it builds the card
  // model of every row.
  const { table, desktop, grouping, tree, detail, selection } = input;
  const pinning = grouping || tree ? undefined : input.pinning;
  const options = input.options as HeadlessRowsOptions<TRow>;
  const assembly = resolveAssembly<TRow>(options.assembly);
  const rows = table.rows.value;
  const columns = table.columns.value;
  // The models the table built before this projection, read only for a row
  // that is drawn: reading `mobile.rows` builds the card model.
  const base = once(() => new Map(desktop.rows.map((row) => [row.key, row])));
  const cardBase = once(
    () => new Map(input.mobile.rows.map((row) => [row.key, row]))
  );
  // Each row's key read once for this pass: the inventory, the cells, the
  // slots and the index below all ask for it.
  const rowKey = keyCache(table.rowKey);
  const partition = pinning
    ? partitionPinnedRows(rows, pinning.state, rowKey)
    : { top: [], scroll: rows, bottom: [] };
  const visual = (
    input.rowInventory ??
    tableRowInventory({
      rows,
      rowKey,
      grouping,
      tree,
      pinning,
    })
  ).visibleRows;
  const visualIds = visual.map(rowKey);
  const summary = resolvePinnedRows(toValue(options.pinnedRows));
  const extras = options.extraRows as readonly NeutralExtraRow[] | undefined;
  // A data-cell span cannot cross a structural group or open detail row.
  // Core still resolves, clamps and clips the actual geometry.
  const groupFor = new Map(
    grouping?.entries.flatMap((entry) =>
      entry.kind === "row" ? [[entry.key, entry.groupKey] as const] : []
    )
  );
  const runs: number[] = [];
  for (let index = visual.length - 1; index >= 0; index--) {
    const id = visualIds[index];
    const nextId = visualIds[index + 1];
    if (id === undefined) continue;
    runs[index] =
      index + 1 < visual.length &&
      !detail?.expansion.isExpanded(id) &&
      (!grouping ||
        (nextId !== undefined && groupFor.get(id) === groupFor.get(nextId)))
        ? 1 + (runs[index + 1] ?? 0)
        : 1;
  }
  const rawCells = assembly.buildBodyCells({
    rows: visual,
    columns,
    getRowId: rowKey,
    getCellSpan:
      options.getCellSpan && (grouping || detail)
        ? (args) =>
            resolveCellSpan(
              args,
              options.getCellSpan,
              columns.length - args.columnIndex,
              runs[args.sectionRowIndex] ?? 1
            )
        : options.getCellSpan,
    firstRowIndex: table.windowStart.value,
    pinOffset: table.layout.value.pinOffset,
  });
  const cells = assembly.inflateBodyCellRowSpans(rawCells, visualIds, extras);
  const dataIndex = rowPositions(rows, rowKey);
  // A card and a pinned summary show every column once: one list for all.
  const plainCells: readonly BodyCell<TRow>[] = Object.freeze(
    columns.map((column, columnIndex) =>
      Object.freeze({ column, columnIndex, colSpan: 1, rowSpan: 1 })
    )
  );
  const make = (
    args: DesktopRowWiringArgs<TRow>,
    card: boolean
  ): TableRowModel<TRow> => {
    const { row, id, summary: isSummary, rowPinSide, treeEntry } = args;
    const index = isSummary
      ? args.index
      : table.windowStart.value + (dataIndex.find(id) ?? args.index);
    const prior = once(() => {
      if (isSummary) return undefined;
      const previous = card ? cardBase() : base();
      return previous.get(id);
    });
    const rowCells: readonly BodyCell<TRow>[] =
      card || isSummary ? plainCells : (cells.get(id) ?? []);
    const part = isSummary
      ? pinnedSummaryPart(rowPinSide ?? "top")
      : pinnedRowPart(rowPinSide);
    const rowAttrs = () => {
      if (isSummary)
        return {
          "data-adapttable-part": part,
          "data-row-id": id,
          "data-stagger": "",
          ...(card ? { role: "listitem" } : {}),
        };
      if (card)
        return { ...table.cardAttrs(row, args.index, {}), role: "listitem" };
      return prior()?.attrs ?? table.rowAttrs(row, args.index, {});
    };
    const gridcell = tree !== undefined && !grouping;
    const cellAttrs = (cell: BodyCell<TRow>, column: ColumnDef<TRow>) => {
      const flash =
        !isSummary && table.isCellFlashing(row, column.key) ? "" : undefined;
      if (card)
        return toVueAttrs({
          "data-column-key": column.key,
          "data-flash": flash,
        });
      const span = cellSpanMark(cell.colSpan, cell.rowSpan);
      // A cell that spans nothing, sits in no pinned row and did not just
      // change is the same in every row: one object for the column.
      if (!span && !rowPinSide && flash === undefined)
        return unspannedCellAttrs(columnCellAttrs(table, column), gridcell);
      return mergeVueAttrs(columnCellAttrs(table, column), {
        colspan: cell.colSpan,
        rowspan: cell.rowSpan,
        "data-cell-span": span,
        "data-cell-span-appearance": span
          ? (options.cellSpanAppearance ?? "merged")
          : undefined,
        "data-flash": flash,
        ...(gridcell ? { role: "gridcell" } : {}),
        style: {
          ...pinnedRowCellStyle(
            rowPinSide,
            options.rowPinOffset ?? 0,
            table.layout.value.pinOffset(column.key) !== undefined
          ),
          ...mergedCellStyle(
            cell.colSpan,
            cell.rowSpan,
            options.cellSpanAppearance
          ),
        },
      });
    };
    const cellModel = (cell: BodyCell<TRow>): TableCellModel<TRow> => {
      const column = cell.column as ColumnDef<TRow>;
      return {
        key: column.key,
        tree: hierarchyCell({
          columnKey: column.key,
          entry: treeEntry,
          tree,
          labels: table.labels.value,
          dir: () => table.dir.value,
          card,
        }),
        context: {
          row,
          rowIndex: index,
          column,
          value: table.cellValue(column, row),
        },
        attrs: cellAttrs(cell, column),
      };
    };
    const cellModels = lazyCells(() => rowCells.map(cellModel));
    // Built when the row is drawn: a windowed body draws a few of many rows.
    const checkboxAttrs = once(() =>
      isSummary
        ? undefined
        : (prior()?.checkboxAttrs ?? selection?.rowCheckboxAttrs(id))
    );
    const expandCellAttrs = once(() => ({
      style: pinnedRowCellStyle(rowPinSide, options.rowPinOffset ?? 0, false),
    }));
    const rowDetail = once(() =>
      hierarchyDetail(
        row,
        id,
        isSummary ? undefined : detail,
        table.labels.value
      )
    );
    const attrs = once(() => {
      const hierarchy = hierarchyRowAttrs(treeEntry, card);
      return mergeVueAttrs(rowAttrs(), {
        class: options.rowClassName?.(row, index),
        ...hierarchy,
        style: {
          ...resolveRowStyle(options.rowStyle, options.rowHeight, row, index),
          ...(hierarchy.style as object | undefined),
        },
        ...(part ? { "data-adapttable-part": part } : {}),
      });
    });
    const model: TableRowModel<TRow> = {
      key: id,
      row,
      index,
      summary: isSummary,
      get checkboxAttrs() {
        return checkboxAttrs();
      },
      get expandCellAttrs() {
        return expandCellAttrs();
      },
      get detail() {
        return rowDetail();
      },
      get attrs() {
        return attrs();
      },
      get cells() {
        return cellModels();
      },
    };
    ROW_PINNED.set(model, isSummary === true || rowPinSide !== undefined);
    if (card)
      ROW_OPEN.set(
        model,
        () => !isSummary && detail?.expansion.isExpanded(id) === true
      );
    ROW_HEIGHT.set(model, () =>
      resolveRowHeight(options.rowHeight, row, index)
    );
    ROW_SPANS.set(
      model,
      rowCells.some((cell) => cell.rowSpan > 1)
    );
    return model;
  };
  const leadingColumns = [
    desktop.expandLabel,
    desktop.headerCheckboxAttrs,
    desktop.reorderLabel,
  ].filter(Boolean).length;
  const scrollEntries = partition.scroll.map((row) => {
    const key = rowKey(row);
    return { row, key, index: dataIndex.find(key) ?? 0 };
  });
  const slots = (card: boolean): readonly HeadlessBodySlot<TRow>[] =>
    desktopBodySlots<TRow, TableRowModel<TRow>, VNodeChild, CssProperties>({
      rows,
      getRowId: rowKey,
      pinnedTopRows: partition.top,
      pinnedBottomRows: partition.bottom,
      pinnedSummaryTop: summary.top,
      pinnedSummaryBottom: summary.bottom,
      extraRows: extras,
      extraFill: (key) =>
        assembly.extraHostFillStyle(
          key,
          extras,
          rows,
          rowKey,
          options.rowStyle
        ),
      insertExtraRows: assembly.insertExtraRows,
      insertExtrasBeforeRows: assembly.insertExtrasBeforeRows,
      paddingTop: 0,
      paddingBottom: 0,
      grouping,
      tree: grouping ? undefined : tree,
      entries: scrollEntries,
      columnSpan: desktop.columnCount,
      wiring: (args) => make(args, card),
    }).map((slot) => {
      if (slot.kind === "group" && grouping)
        return {
          ...slot,
          model: {
            columns,
            labels: table.labels.value,
            leadingColumns,
            trailingColumns: desktop.actionsLabel ? 1 : 0,
            // Read when the group row is drawn, so a selection change
            // redraws that row and leaves the body model as it is.
            get selection() {
              return selection?.state.value;
            },
            onToggle: grouping.collapsed.toggle,
            onShowMore: grouping.showMore,
          },
        };
      if (slot.kind !== "extra" || card) return slot;
      const beforeId = options.extraRows?.find(
        (extra) => extra.key === slot.key
      )?.beforeRowId;
      return beforeId
        ? {
            ...slot,
            coveredSlots: assembly.extraCoveredTableSlots(beforeId, {
              visualIds,
              cellsByRow: cells,
              extraRows: extras,
              leadingCells: leadingColumns,
            }),
          }
        : slot;
    });
  // The first card after the pinned ones begins a line of the list, and so
  // does the first one pinned below, windowed or not: the list does not shift
  // when a spacer arrives between them.
  const anyPinned =
    partition.top.length +
      partition.bottom.length +
      summary.top.length +
      summary.bottom.length >
    0;
  const placed = (
    list: readonly HeadlessBodySlot<TRow>[]
  ): readonly HeadlessBodySlot<TRow>[] => {
    if (!anyPinned) return list;
    let pinnedAbove = false;
    let scrolled = false;
    let below = false;
    return list.map((slot) => {
      const pinned =
        slot.kind === "row" && projectedRowPinned(slot.wiring) === true;
      const starts = pinned
        ? scrolled && !below
        : slot.kind === "row" && pinnedAbove && !scrolled;
      if (pinned && !scrolled) pinnedAbove = true;
      if (pinned && scrolled) below = true;
      if (!pinned) scrolled = true;
      return starts ? { ...slot, attrs: { style: LINE_START_STYLE } } : slot;
    });
  };
  // A computed, so the cards follow a label or a total that changes while
  // this body stays as it is.
  const cards = computed(() => ({
    ...input.mobile,
    bodySlots: placed(slots(true)),
    // A tree draws one card to a line: the indent shows the hierarchy.
    oneCardPerLine: tree !== undefined && !grouping,
  }));
  return {
    desktop: {
      ...desktop,
      attrs:
        tree && !grouping
          ? { ...desktop.attrs, ...treeTableAria(tree.entries.length) }
          : desktop.attrs,
      bodySlots: slots(false),
    },
    get mobile() {
      return cards.value;
    },
  };
}
