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
  type TreeEntry,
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
  type RowPinSide,
  rowPositions,
  treeTableAria,
} from "@adapttable/core/binding";
import { computed, toValue, type VNodeChild } from "vue";

import {
  type Attrs,
  isKeyable,
  keptAttrs,
  mergeVueAttrs,
  sameAttrs,
  sameEntries,
  toVueAttrs,
} from "../attrs";
import type { ColumnDef } from "../columnDef";
import type { TableRowDetail } from "../hierarchy/models";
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
  lazily,
  type TableBodySlot,
  type TableCellModel,
  type TableRowModel,
} from "../layout/tableModels";
import type { RowSelection } from "../selection/selection";
import type { UseDataTableResult } from "../useDataTable";
import type { ExtraRow } from "./extraRows";
import { markProjectedRow, projectedRowPinned } from "./projectedRowMarks";
export {
  projectedRowHeight,
  projectedRowOpen,
  projectedRowPinned,
  projectedRowSpans,
} from "./projectedRowMarks";
/** What a card that begins a line is placed with: one object for every pass. */
const LINE_START_ATTRS: Attrs = { style: LINE_START_STYLE };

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

/**
 * What every row of a body is made from, beside its own parts. Their rows are
 * kept while none of it changes.
 */
type BodyParts<TRow> = Pick<
  HeadlessRowsOptions<TRow>,
  | "cellSpanAppearance"
  | "rowClassName"
  | "rowStyle"
  | "rowHeight"
  | "rowPinOffset"
> & {
  readonly table: UseDataTableResult<TRow>;
  readonly selection: RowSelection | undefined;
  readonly gridcell: boolean;
  readonly treeColumn: string | undefined;
};

/** What one row is made from: a row whose parts are the same is the same row. */
interface RowParts<TRow> {
  readonly row: TRow;
  readonly id: string;
  /** Its position in the data, and in the section it is drawn in. */
  readonly index: number;
  readonly at: number;
  readonly summary: boolean | undefined;
  readonly pin: RowPinSide | undefined;
  readonly entry: TreeEntry<TRow> | undefined;
  /** How deep under groups its card stands. */
  readonly level: number | undefined;
  readonly cells: readonly BodyCell<TRow>[];
  /** The table's own model of the row, whose attributes this one takes. */
  readonly base: TableRowModel<TRow> | undefined;
  /** Whether its detail is open; `undefined` without a detail. */
  readonly expanded: boolean | undefined;
  /** An open detail's content. */
  readonly detail: TableRowDetail<TRow>["render"] | undefined;
}

/** The rows one table's body made, by the row each is of. */
interface KeptBody<TRow> {
  readonly parts: BodyParts<TRow>;
  readonly rows: WeakMap<
    object,
    { readonly parts: RowParts<TRow>; readonly model: TableRowModel<TRow> }
  >;
  /** Read when a control is used, so a kept row acts on the current state. */
  toggleNode?: (id: string) => void;
  toggleDetail?: (id: string) => void;
}

/** Each table's body, and its cards. */
const BODIES: readonly [
  WeakMap<object, KeptBody<unknown>>,
  WeakMap<object, KeptBody<unknown>>,
] = [new WeakMap(), new WeakMap()];

/** This table's body, made anew when what all its rows read has changed. */
function keptBody<TRow>(card: boolean, parts: BodyParts<TRow>): KeptBody<TRow> {
  const bodies = BODIES[card ? 1 : 0];
  const known = bodies.get(parts.table) as KeptBody<TRow> | undefined;
  if (known && sameAttrs(known.parts, parts)) return known;
  const body: KeptBody<TRow> = { parts, rows: new WeakMap() };
  bodies.set(parts.table, body as KeptBody<unknown>);
  return body;
}

function sameCells<TRow>(
  previous: readonly BodyCell<TRow>[],
  next: readonly BodyCell<TRow>[]
): boolean {
  return (
    previous.length === next.length &&
    previous.every((cell, index) => {
      const other = next[index];
      return (
        cell.column === other?.column &&
        cell.colSpan === other.colSpan &&
        cell.rowSpan === other.rowSpan
      );
    })
  );
}

/** Whether a row drawn from `previous` is the one `next` describes. */
function sameRow<TRow>(
  previous: RowParts<TRow>,
  next: RowParts<TRow>
): boolean {
  return (
    previous.base === next.base &&
    previous.id === next.id &&
    previous.index === next.index &&
    previous.at === next.at &&
    previous.summary === next.summary &&
    previous.pin === next.pin &&
    previous.expanded === next.expanded &&
    previous.detail === next.detail &&
    previous.level === next.level &&
    sameEntries(previous.entry, next.entry) &&
    sameCells(previous.cells, next.cells)
  );
}

/** One row of a body, the same object while its parts are the same. */
function bodyRow<TRow>(
  body: KeptBody<TRow>,
  parts: RowParts<TRow>,
  card: boolean
): TableRowModel<TRow> {
  const { row } = parts;
  if (!isKeyable(row)) return makeRow(body, parts, card);
  const known = body.rows.get(row);
  if (known && sameRow(known.parts, parts)) return known.model;
  const model = makeRow(body, parts, card);
  body.rows.set(row, { parts, model });
  return model;
}

/**
 * A row's model. It lives as long as the row is drawn, so it holds the row's
 * own parts and nothing of the pass that made it.
 */
function makeRow<TRow>(
  body: KeptBody<TRow>,
  parts: RowParts<TRow>,
  card: boolean
): TableRowModel<TRow> {
  const { table, selection, gridcell, treeColumn, ...options } = body.parts;
  const { row, id, index, base, entry, pin, summary } = parts;
  const part = summary ? pinnedSummaryPart(pin ?? "top") : pinnedRowPart(pin);
  const pinOffset = options.rowPinOffset ?? 0;
  // The table's own attributes, the same object while each of them is, so a
  // change around the row does not draw it again.
  const ownAttrs = lazily<Attrs>(() => {
    if (summary)
      return {
        "data-adapttable-part": part,
        "data-row-id": id,
        "data-stagger": "",
        ...(card ? { role: "listitem" } : {}),
      };
    if (card)
      return { ...table.cardAttrs(row, parts.at, {}), role: "listitem" };
    return base?.attrs ?? table.rowAttrs(row, parts.at, {});
  }, keptAttrs);
  const cellAttrs = (cell: BodyCell<TRow>, column: ColumnDef<TRow>) => {
    const flash =
      !summary && table.isCellFlashing(row, column.key) ? "" : undefined;
    if (card)
      return toVueAttrs({ "data-column-key": column.key, "data-flash": flash });
    const span = cellSpanMark(cell.colSpan, cell.rowSpan);
    // A cell that spans nothing, sits in no pinned row and did not just
    // change is the same in every row: one object for the column.
    if (!span && !pin && flash === undefined)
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
          pin,
          pinOffset,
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
  const cells = lazily(() =>
    parts.cells.map((cell): TableCellModel<TRow> => {
      const column = cell.column as ColumnDef<TRow>;
      return {
        key: column.key,
        tree:
          column.key === treeColumn
            ? hierarchyCell({
                entry,
                toggle: () => body.toggleNode?.(id),
                labels: table.labels.value,
                dir: () => table.dir.value,
                card,
              })
            : undefined,
        context: {
          row,
          rowIndex: index,
          column,
          value: table.cellValue(column, row),
        },
        attrs: cellAttrs(cell, column),
      };
    })
  );
  // Built when the row is drawn: a windowed body draws a few of many rows.
  const checkboxAttrs = lazily(() =>
    summary
      ? undefined
      : (base?.checkboxAttrs ?? selection?.rowCheckboxAttrs(id))
  );
  const expandCellAttrs = lazily(() => ({
    style: pinnedRowCellStyle(pin, pinOffset, false),
  }));
  const detail = lazily(() =>
    parts.expanded === undefined
      ? undefined
      : hierarchyDetail(
          parts.expanded,
          () => body.toggleDetail?.(id),
          () => parts.detail?.(row),
          table.labels.value
        )
  );
  const attrs = lazily(() => {
    const hierarchy = hierarchyRowAttrs(entry, card, parts.level);
    return mergeVueAttrs(ownAttrs(), {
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
    summary,
    get checkboxAttrs() {
      return checkboxAttrs();
    },
    get expandCellAttrs() {
      return expandCellAttrs();
    },
    get detail() {
      return detail();
    },
    get attrs() {
      return attrs();
    },
    get cells() {
      return cells();
    },
  };
  markProjectedRow(model, {
    pinned: summary === true || pin !== undefined,
    spans: parts.cells.some((cell) => cell.rowSpan > 1),
    height: () => resolveRowHeight(options.rowHeight, row, index),
    ...(card ? { open: () => parts.expanded === true } : {}),
  });
  return model;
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
  const bodyOf = (card: boolean): KeptBody<TRow> => {
    const body = keptBody(card, {
      table,
      selection,
      gridcell: tree !== undefined && !grouping,
      treeColumn: tree?.columnKey,
      cellSpanAppearance: options.cellSpanAppearance,
      rowClassName: options.rowClassName,
      rowStyle: options.rowStyle,
      rowHeight: options.rowHeight,
      rowPinOffset: options.rowPinOffset,
    });
    body.toggleNode = tree?.expansion.toggle;
    body.toggleDetail = detail?.expansion.toggle;
    return body;
  };
  // A group's rows stand one step under it, as a node's children do.
  const groupedLevels = lazily(() => {
    const levels = new Map<string, number>();
    let level = 0;
    for (const entry of grouping?.entries ?? []) {
      if (entry.kind === "group") level = entry.level + 1;
      else if (entry.kind === "row") levels.set(entry.key, level);
    }
    return levels;
  });
  const make = (
    body: KeptBody<TRow>,
    args: DesktopRowWiringArgs<TRow>,
    card: boolean
  ): TableRowModel<TRow> => {
    const { row, id, summary: isSummary } = args;
    const position = isSummary ? undefined : dataIndex.find(id);
    const expanded = isSummary ? undefined : detail?.expansion.isExpanded(id);
    const plain = card ? input.mobile : desktop;
    const base = position === undefined ? undefined : plain.rows[position];
    return bodyRow(
      body,
      {
        row,
        id,
        index: isSummary
          ? args.index
          : table.windowStart.value + (position ?? args.index),
        at: args.index,
        summary: isSummary,
        pin: args.rowPinSide,
        entry: args.treeEntry,
        level: card ? groupedLevels().get(id) : undefined,
        cells: card || isSummary ? plainCells : (cells.get(id) ?? []),
        base: base?.row === row ? base : undefined,
        expanded,
        detail: expanded ? detail?.render : undefined,
      },
      card
    );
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
  const slots = (card: boolean): readonly HeadlessBodySlot<TRow>[] => {
    const body = bodyOf(card);
    return desktopBodySlots<
      TRow,
      TableRowModel<TRow>,
      VNodeChild,
      CssProperties
    >({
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
      wiring: (args) => make(body, args, card),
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
  };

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
      return starts ? { ...slot, attrs: LINE_START_ATTRS } : slot;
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
