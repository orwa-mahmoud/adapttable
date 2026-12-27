/**
 * The desktop body's slots, in reading order: summary rows, pinned rows, the
 * top pad, the grouped or scrolled rows, the bottom pad, then the bottom pins
 * and summaries.
 *
 * A module of its own: a binding that draws a plain body straight from its
 * rows loads this only for a body with more than rows in it.
 */

import type { GroupedFlatEntry } from "../grouping/groupRows";
import { preparedBodyEntries } from "../rows/bodyRowEntries";
import {
  type ExtraEntry,
  type ExtraRow,
  isExtraEntry,
} from "../rows/extraRows";
import { pinnedSummaryEntries } from "../rows/pinnedSummaryRows";
import type { RowPinSide } from "../rows/rowPinModel";
import { rowPositions } from "../rows/rowPositions";
import type { TreeEntry } from "../tree/treeRows";
import type { VirtualTableRow } from "../virtual/virtualTableModel";
import type { ChromeBodySlot, ChromeGroupEntry } from "./chromeModel";
import type { DesktopRowWiringArgs } from "./desktopRowModel";

/**
 * What {@link desktopBodySlots} lays out.
 *
 * @public
 */
export interface DesktopBodySlotsInput<TRow, TWiring, TStyle> {
  /** Top-pinned data rows. */
  readonly pinnedTopRows: readonly TRow[];
  /** Bottom-pinned data rows. */
  readonly pinnedBottomRows: readonly TRow[];
  /** Host summary rows above the body. */
  readonly pinnedSummaryTop: readonly TRow[];
  /** Host summary rows below the body. */
  readonly pinnedSummaryBottom: readonly TRow[];
  /** Host-injected rows. */
  readonly extraRows: readonly ExtraRow[] | undefined;
  /** The fill style for one extra row. */
  readonly extraFill: (key: string) => TStyle | undefined;
  /** Place extras among keyed entries. */
  readonly insertExtraRows: <T extends { key: string }>(
    entries: readonly T[],
    extras: readonly ExtraRow[] | undefined,
    keyOf: (entry: T) => string
  ) => readonly (T | ExtraEntry)[];
  /** Place extras among pinned rows. */
  readonly insertExtrasBeforeRows: (
    rows: readonly TRow[],
    extras: readonly ExtraRow[] | undefined,
    getRowId: (row: TRow) => string
  ) => readonly ({ key: string; row: TRow } | ExtraEntry)[];
  /** Top virtual spacer. */
  readonly paddingTop: number;
  /** Bottom virtual spacer. */
  readonly paddingBottom: number;
  /**
   * The place of the first grouped or tree entry given, among all of them,
   * when a window cut them.
   */
  readonly firstEntry?: number;
  /**
   * How many rows the table holds between its summary rows, drawn or not;
   * the rendered rows' number when omitted.
   */
  readonly rowCount?: number;
  /** Grouped entries, when grouping renders. */
  readonly grouping:
    { readonly entries: readonly GroupedFlatEntry<TRow>[] } | undefined;
  /** The rendered row entries. */
  readonly entries: readonly VirtualTableRow<TRow>[];
  /** The tree, when rows are a tree. */
  readonly tree: { readonly entries: readonly TreeEntry<TRow>[] } | undefined;
  /** Row identity. */
  readonly getRowId: (row: TRow) => string;
  /** Full-width colSpan. */
  readonly columnSpan: number;
  /** The rendered rows. */
  readonly rows: readonly TRow[];
  /** Build one row's wiring. */
  readonly wiring: (args: DesktopRowWiringArgs<TRow>) => TWiring;
}

function isGroupEntry<TRow>(
  entry: GroupedFlatEntry<TRow>
): entry is ChromeGroupEntry<TRow> {
  return (
    entry.kind === "group" ||
    entry.kind === "groupFooter" ||
    entry.kind === "groupMore"
  );
}

/** A separator or a full-width row, as an entry of the body. */
interface ExtraSlotEntry {
  readonly kind: "separator" | "fullWidth";
  readonly key: string;
  readonly render?: () => unknown;
}

/** The adders a walk over grouped entries draws with. */
interface BodySlotAdders<TRow, TWiring, TNode, TStyle> {
  readonly slot: (slot: ChromeBodySlot<TRow, TWiring, TNode, TStyle>) => void;
  readonly row: (
    key: string,
    place: Pick<DesktopRowWiringArgs<TRow>, "row" | "index" | "id"> &
      Partial<DesktopRowWiringArgs<TRow>>
  ) => void;
  readonly extra: (entry: ExtraSlotEntry, windowIndex?: number) => void;
}

/**
 * The body in reading order, `drawGrouped` in place of the flat or tree rows
 * when it is given.
 */
function bodySlots<TRow, TWiring, TNode, TStyle>(
  input: DesktopBodySlotsInput<TRow, TWiring, TStyle>,
  drawGrouped?: (add: BodySlotAdders<TRow, TWiring, TNode, TStyle>) => void
): ChromeBodySlot<TRow, TWiring, TNode, TStyle>[] {
  const slots: ChromeBodySlot<TRow, TWiring, TNode, TStyle>[] = [];
  const { getRowId, columnSpan, extraFill, firstEntry } = input;

  const addRow: BodySlotAdders<TRow, TWiring, TNode, TStyle>["row"] = (
    key,
    place
  ) => {
    slots.push({
      kind: "row",
      key,
      wiring: input.wiring({
        sourceIndex: place.index,
        rowPinSide: undefined,
        treeEntry: undefined,
        measure: false,
        ...place,
      }),
    });
  };

  const addExtra = (
    { kind, key, render }: ExtraSlotEntry,
    windowIndex?: number
  ) => {
    slots.push({
      kind: "extra",
      key,
      extraKind: kind,
      colSpan: columnSpan,
      render:
        kind === "fullWidth"
          ? (render as (() => TNode) | undefined)
          : undefined,
      fillStyle: extraFill(key),
      windowIndex,
    });
  };

  const summaries = (
    rows: readonly TRow[],
    side: RowPinSide,
    rowsAbove: number
  ) => {
    for (const { row, index, id } of pinnedSummaryEntries(rows, side)) {
      addRow(id, {
        row,
        index,
        id,
        rowPinSide: side,
        summary: true,
        drawnIndex: rowsAbove + index,
      });
    }
  };

  const positions = rowPositions(input.rows, getRowId);
  const pinned = (rows: readonly TRow[], side: RowPinSide) => {
    for (const slot of input.insertExtrasBeforeRows(
      rows,
      input.extraRows,
      getRowId
    )) {
      if (isExtraEntry(slot)) {
        addExtra(slot);
        continue;
      }
      const { row, key } = slot;
      const id = getRowId(row);
      addRow(key, {
        row,
        index: positions.find(id) ?? 0,
        id,
        rowPinSide: side,
      });
    }
  };

  const pad = (key: "pad-top" | "pad-bottom", height: number) => {
    if (height > 0)
      slots.push({ kind: "virtualPad", key, height, colSpan: columnSpan });
  };

  const scrolled = () => {
    if (drawGrouped) {
      drawGrouped({
        slot: (slot) => slots.push(slot),
        row: addRow,
        extra: addExtra,
      });
      return;
    }
    for (const slot of input.insertExtraRows(
      preparedBodyEntries(input.entries, input.tree, firstEntry),
      input.extraRows,
      (entry) => entry.key
    )) {
      if (isExtraEntry(slot)) {
        addExtra(slot);
        continue;
      }
      const { row, index, key, treeEntry, sourceIndex = index } = slot;
      const id = getRowId(row);
      addRow(key, { row, index, id, sourceIndex, treeEntry, measure: true });
    }
  };

  summaries(input.pinnedSummaryTop, "top", 0);
  pinned(input.pinnedTopRows, "top");
  pad("pad-top", input.paddingTop);
  scrolled();
  pad("pad-bottom", input.paddingBottom);
  pinned(input.pinnedBottomRows, "bottom");
  summaries(
    input.pinnedSummaryBottom,
    "bottom",
    input.pinnedSummaryTop.length + (input.rowCount ?? input.rows.length)
  );
  return slots;
}

/**
 * {@link desktopBodySlots} for a table that is not grouped: `grouping` is not
 * read, and a bundle that uses this one alone holds no grouped rows' code.
 *
 * @param input - The rows and what surrounds them.
 * @returns The slots, in reading order.
 *
 * @public
 */
export function desktopFlatBodySlots<
  TRow,
  TWiring,
  TNode = unknown,
  TStyle = unknown,
>(
  input: DesktopBodySlotsInput<TRow, TWiring, TStyle>
): ChromeBodySlot<TRow, TWiring, TNode, TStyle>[] {
  return bodySlots(input);
}

/**
 * The desktop body in reading order: summary rows, pinned rows (with their
 * extras), the top pad, the grouped or scrolled rows (with theirs), the
 * bottom pad, then the bottom pins and summaries.
 *
 * @public
 */
export function desktopBodySlots<
  TRow,
  TWiring,
  TNode = unknown,
  TStyle = unknown,
>(
  input: DesktopBodySlotsInput<TRow, TWiring, TStyle>
): ChromeBodySlot<TRow, TWiring, TNode, TStyle>[] {
  const { grouping, getRowId, firstEntry } = input;
  if (!grouping) return bodySlots(input);
  return bodySlots(input, (add) => {
    for (const [offset, entry] of grouping.entries.entries()) {
      const windowIndex =
        firstEntry === undefined ? undefined : firstEntry + offset;
      if (isExtraEntry(entry)) {
        add.extra(entry, windowIndex);
      } else if (isGroupEntry(entry)) {
        add.slot({ kind: "group", key: entry.key, entry, windowIndex });
      } else {
        const { row, index, key } = entry;
        const id = getRowId(row);
        add.row(key, { row, index, id, measure: true, windowIndex });
      }
    }
  });
}
