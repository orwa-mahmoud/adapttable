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
import type {
  ChromeBodySlot,
  ChromeExtraSlot,
  ChromeGroupEntry,
} from "./chromeModel";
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

function extraSlot<TNode, TStyle>(
  slot: {
    kind: "separator" | "fullWidth";
    key: string;
    render?: () => unknown;
  },
  columnSpan: number,
  extraFill: (key: string) => TStyle | undefined,
  windowIndex?: number
): ChromeExtraSlot<TNode, TStyle> {
  return {
    kind: "extra",
    key: slot.key,
    extraKind: slot.kind,
    colSpan: columnSpan,
    render:
      slot.kind === "fullWidth"
        ? (slot.render as (() => TNode) | undefined)
        : undefined,
    fillStyle: extraFill(slot.key),
    ...(windowIndex === undefined ? {} : { windowIndex }),
  };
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
  const slots: ChromeBodySlot<TRow, TWiring, TNode, TStyle>[] = [];
  const { getRowId, columnSpan, extraFill, firstEntry } = input;

  const summaries = (
    rows: readonly TRow[],
    side: RowPinSide,
    rowsAbove: number
  ) => {
    for (const entry of pinnedSummaryEntries(rows, side)) {
      slots.push({
        kind: "row",
        key: entry.id,
        wiring: input.wiring({
          row: entry.row,
          index: entry.index,
          id: entry.id,
          sourceIndex: entry.index,
          rowPinSide: side,
          treeEntry: undefined,
          measure: false,
          summary: true,
          drawnIndex: rowsAbove + entry.index,
        }),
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
        slots.push(extraSlot<TNode, TStyle>(slot, columnSpan, extraFill));
        continue;
      }
      const id = getRowId(slot.row);
      const sourceIndex = positions.find(id) ?? 0;
      slots.push({
        kind: "row",
        key: slot.key,
        wiring: input.wiring({
          row: slot.row,
          index: sourceIndex,
          id,
          sourceIndex,
          rowPinSide: side,
          treeEntry: undefined,
          measure: false,
        }),
      });
    }
  };

  const pad = (key: "pad-top" | "pad-bottom", height: number) => {
    if (height > 0)
      slots.push({ kind: "virtualPad", key, height, colSpan: columnSpan });
  };

  summaries(input.pinnedSummaryTop, "top", 0);
  pinned(input.pinnedTopRows, "top");
  pad("pad-top", input.paddingTop);
  if (input.grouping) {
    for (const [offset, entry] of input.grouping.entries.entries()) {
      const windowed =
        firstEntry === undefined ? {} : { windowIndex: firstEntry + offset };
      if (entry.kind === "separator" || entry.kind === "fullWidth") {
        slots.push(
          extraSlot<TNode, TStyle>(
            entry,
            columnSpan,
            extraFill,
            windowed.windowIndex
          )
        );
        continue;
      }
      if (isGroupEntry(entry)) {
        slots.push({ kind: "group", key: entry.key, entry, ...windowed });
        continue;
      }
      slots.push({
        kind: "row",
        key: entry.key,
        wiring: input.wiring({
          row: entry.row,
          index: entry.index,
          id: getRowId(entry.row),
          sourceIndex: entry.index,
          rowPinSide: undefined,
          treeEntry: undefined,
          measure: true,
          ...windowed,
        }),
      });
    }
  } else {
    for (const slot of input.insertExtraRows(
      preparedBodyEntries(input.entries, input.tree, firstEntry),
      input.extraRows,
      (entry) => entry.key
    )) {
      if (isExtraEntry(slot)) {
        slots.push(extraSlot<TNode, TStyle>(slot, columnSpan, extraFill));
        continue;
      }
      const { row, index, key, treeEntry, sourceIndex } = slot;
      slots.push({
        kind: "row",
        key,
        wiring: input.wiring({
          row,
          index,
          id: getRowId(row),
          sourceIndex: sourceIndex ?? index,
          rowPinSide: undefined,
          treeEntry,
          measure: true,
        }),
      });
    }
  }
  pad("pad-bottom", input.paddingBottom);
  pinned(input.pinnedBottomRows, "bottom");
  summaries(
    input.pinnedSummaryBottom,
    "bottom",
    input.pinnedSummaryTop.length + (input.rowCount ?? input.rows.length)
  );
  return slots;
}
