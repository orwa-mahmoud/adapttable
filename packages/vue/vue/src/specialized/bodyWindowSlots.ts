/**
 * A body cut to a window: its pinned rows, the rows the window holds, and a
 * spacer for the rows above and below them.
 *
 * A module of its own. The row window draws through it, and so does a table
 * that draws its first screenful while the window's file is on the way,
 * without loading the window.
 */
import { type KeyedVirtualization } from "@adapttable/core";
import {
  CARD_LINE_ATTRIBUTE,
  cardPositionAttributes,
  DEFAULT_CARD_SIZE_PX,
  DEFAULT_ROW_SIZE_PX,
  gridRowAttributes,
} from "@adapttable/core/binding";

import type { Attrs, ElementRef } from "../attrs";
import type {
  DesktopTableModel,
  MobileCardsModel,
  TableBodySlot,
  TableRowModel,
} from "../layout/tableModels";
import {
  projectedRowHeight,
  projectedRowPinned,
} from "../rows/projectedRowMarks";

/** The options a window sizes itself from. */
export interface WindowSizeOptions {
  readonly estimateRowSize?: number;
  readonly estimateCardSize?: number;
  readonly virtualOverscan?: number;
  readonly maxHeight?: number | string;
}

/**
 * The estimated size of an entry that states none.
 *
 * @param options - The table's window options.
 * @param cards - Whether the body draws cards.
 */
export function windowEntrySize(
  options: WindowSizeOptions,
  cards: boolean
): number {
  return cards
    ? (options.estimateCardSize ?? DEFAULT_CARD_SIZE_PX)
    : (options.estimateRowSize ?? DEFAULT_ROW_SIZE_PX);
}

/** Whether a slot stays out of the scrolled window. */
function pinned<TRow>(slot: TableBodySlot<TRow>): boolean {
  if (slot.kind !== "row") return false;
  // The projection knows which rows are pinned without building their
  // attributes; a body built elsewhere is read from its attributes.
  const known = projectedRowPinned(slot.wiring);
  if (known !== undefined) return known;
  const part = slot.wiring.attrs["data-adapttable-part"];
  return (
    slot.wiring.summary === true ||
    (typeof part === "string" && part.startsWith("pinned-"))
  );
}
/**
 * A row's explicit height for the size estimate: from the projection when it
 * built the row, so no row attributes are built for rows never drawn; from the
 * row's style otherwise.
 */
function explicitHeight<TRow>(row: TableRowModel<TRow>): number {
  const projected = projectedRowHeight(row);
  if (projected !== undefined) return projected ?? Number.NaN;
  const style = row.attrs.style as { height?: number | string } | undefined;
  return Number.parseFloat(String(style?.height ?? ""));
}
/** A body's slots, split into the pinned rows and the scrolled entries. */
export function bodySections<TRow>(slots: readonly TableBodySlot<TRow>[]) {
  const firstScroll = slots.findIndex((slot) => !pinned(slot));
  return {
    before:
      firstScroll < 0 ? slots : slots.slice(0, firstScroll).filter(pinned),
    scroll: slots.filter((slot) => !pinned(slot)),
    after: firstScroll < 0 ? [] : slots.slice(firstScroll).filter(pinned),
  };
}
/** The rows among a body's slots. */
export function slotRows<TRow>(
  slots: readonly TableBodySlot<TRow>[]
): readonly TableRowModel<TRow>[] {
  return slots.flatMap((slot) => (slot.kind === "row" ? [slot.wiring] : []));
}
/** What a window added to a row, and the row it made of it. */
interface WindowedRow<TRow> {
  readonly index: number;
  readonly stamp: unknown;
  readonly row: ElementRef<Element> | undefined;
  readonly detail: ElementRef<Element> | undefined;
  readonly line: number | undefined;
  readonly aria: Attrs | undefined;
  readonly wiring: TableRowModel<TRow>;
}

/** Whether a row states the same place as before. */
function sameAria(before: Attrs | undefined, after: Attrs | undefined) {
  const next = Object.entries(after ?? {});
  return (
    Object.keys(before ?? {}).length === next.length &&
    next.every(([name, value]) => before?.[name] === value)
  );
}
/**
 * The rows one surface's window made, by the row each came from. A row a
 * scroll step leaves where it was is handed back as the same object, so it
 * is not drawn again.
 */
export type WindowedRows<TRow> = WeakMap<
  TableRowModel<TRow>,
  WindowedRow<TRow>
>;
/**
 * The body's slots with the scrolled section cut to a window.
 *
 * @param measure - The ref that measures the slot at an index, or nothing
 *   for one that is not measured: a card inside a line of cards.
 * @param kept - The rows an earlier pass made; give the same map on every
 *   pass over one surface.
 * @param stamp - What `rowAria` reads beside the row: a row made under
 *   another stamp is made again.
 * @param lineOf - For a card list windowed by lines: the line a slot begins,
 *   if it begins one. A spacer of no height is then left out, because a card
 *   list puts its gap around every element it holds.
 */
export function windowBodySlots<TRow>(
  slots: readonly TableBodySlot<TRow>[],
  window: KeyedVirtualization,
  columnCount: number,
  measure: (
    index: number,
    detail: boolean,
    key: string
  ) => ((node: Element | null) => void) | undefined,
  sections = bodySections(slots),
  rowAria?: (row: TableRowModel<TRow>) => TableRowModel<TRow>["attrs"],
  kept: WindowedRows<TRow> = new WeakMap(),
  stamp?: unknown,
  lineOf?: (index: number) => number | undefined
): readonly TableBodySlot<TRow>[] {
  if (!window.enabled) return slots;
  const { before, scroll, after } = sections;
  const lineAttrs = (line: number | undefined): Record<string, number> =>
    line === undefined ? {} : { [CARD_LINE_ATTRIBUTE]: line };
  const windowed = (
    base: TableRowModel<TRow>,
    index: number,
    row?: ElementRef<Element>,
    detail?: ElementRef<Element>,
    line?: number
  ): TableRowModel<TRow> => {
    const known = kept.get(base);
    const aria = rowAria?.(base);
    // The refs are compared too: an owner that left and came back hands out
    // new ones for the same key and index.
    if (
      known?.index === index &&
      known.stamp === stamp &&
      known.row === row &&
      known.detail === detail &&
      known.line === line &&
      sameAria(known.aria, aria)
    )
      return known.wiring;
    // The row's own getters stay getters, so what it reads lazily is still
    // read when it is drawn. Written out where it is used: the window is a
    // file of its own, and a helper shared with the table's first file would
    // have to be kept apart in that file for it.
    const lazy = (get: () => unknown): PropertyDescriptor => ({
      get,
      enumerable: true,
      configurable: true,
    });
    const wiring = Object.defineProperties(
      {},
      {
        ...Object.getOwnPropertyDescriptors(base),
        attrs: lazy(() => ({
          ...base.attrs,
          ...aria,
          // A card inside a line of cards keeps its index and is not measured.
          ...(index >= 0 ? { "data-index": index } : {}),
          ...(row ? { ref: row } : {}),
          ...lineAttrs(line),
        })),
        ...(detail
          ? {
              detail: lazy(
                () => base.detail && { ...base.detail, measure: detail }
              ),
            }
          : {}),
      }
    ) as TableRowModel<TRow>;
    kept.set(base, { index, stamp, row, detail, line, aria, wiring });
    return wiring;
  };
  const describePinned = (slot: TableBodySlot<TRow>): TableBodySlot<TRow> => {
    if (!rowAria || slot.kind !== "row" || slot.wiring.summary) return slot;
    return { ...slot, wiring: windowed(slot.wiring, -1) };
  };
  const visible = window.indices.flatMap((index): TableBodySlot<TRow>[] => {
    const slot = scroll[index];
    if (!slot) return [];
    // Asked for on every pass: the refs drop an owner a pass did not name.
    const ref = measure(index, false, slot.key);
    const line = lineOf?.(index);
    return [
      slot.kind === "row"
        ? {
            ...slot,
            wiring: windowed(
              slot.wiring,
              index,
              ref,
              measure(index, true, slot.key),
              line
            ),
          }
        : {
            ...slot,
            attrs: {
              "data-index": index,
              ...(ref ? { ref } : {}),
              ...lineAttrs(line),
            },
          },
    ];
  });
  const pad = (
    key: "pad-top" | "pad-bottom",
    height: number
  ): TableBodySlot<TRow>[] =>
    lineOf !== undefined && height <= 0
      ? []
      : [{ kind: "virtualPad", key, height, colSpan: columnCount }];
  return [
    ...before.map(describePinned),
    ...pad("pad-top", window.paddingTop),
    ...visible,
    ...pad("pad-bottom", window.paddingBottom),
    ...after.map(describePinned),
  ];
}

/** A body's scrolled entries, with the pinned rows drawn above and below them. */
export type BodySections<TRow> = ReturnType<typeof bodySections<TRow>>;

/**
 * Each scrolled entry's estimated size and key, as plain tables built once
 * per body: a virtualizer asks for both again after every measurement.
 *
 * @param slots - The scrolled entries.
 * @param fallback - The size of an entry that states none.
 */
export function slotSizing<TRow>(
  slots: readonly TableBodySlot<TRow>[],
  fallback: number
): {
  readonly estimate: (index: number) => number;
  readonly key: (index: number) => string | number;
} {
  const sizes = new Float64Array(slots.length);
  const keys = new Array<string>(slots.length);
  slots.forEach((slot, index) => {
    const measured =
      slot.kind === "row" ? explicitHeight(slot.wiring) : Number.NaN;
    sizes[index] =
      Number.isFinite(measured) && measured > 0 ? measured : fallback;
    keys[index] = slot.key;
  });
  return {
    estimate: (index) => sizes[index] ?? fallback,
    key: (index) => keys[index] ?? index,
  };
}

/** What a windowed surface is cut with. */
export interface WindowCut<TRow> {
  /** The entries the window holds, and the space around them. */
  readonly window: KeyedVirtualization;
  /** The dataset's row count, for the positions the drawn rows state. */
  readonly rowCount: number;
  /**
   * Where the drawn page starts in the dataset. With it the rows state their
   * place in the order they are drawn, which groups, a tree and pinned rows
   * set; without it, their place in the data.
   */
  readonly firstRow?: number;
  /** The measuring ref of one drawn entry. */
  readonly measure: (
    index: number,
    detail: boolean,
    key: string
  ) => ((node: Element | null) => void) | undefined;
  /** The surface's sections. */
  readonly sections: BodySections<TRow>;
  /** The rows an earlier pass over this surface made. */
  readonly kept: WindowedRows<TRow>;
  /** For cards windowed by lines: the line an entry begins, if it begins one. */
  readonly lineOf?: (index: number) => number | undefined;
}

/** Each body's rows by their place in the order they are drawn. */
const PLACES = new WeakMap<object, ReadonlyMap<string, number>>();

/** A row's place in the dataset, as the reader meets it. */
function placeReader<TRow>(
  slots: readonly TableBodySlot<TRow>[],
  firstRow: number | undefined
): (row: TableRowModel<TRow>) => number {
  if (firstRow === undefined) return (row) => row.index;
  return (row) => {
    // Read only for a drawn row: a body that is not cut asks for none.
    let places = PLACES.get(slots);
    if (!places) {
      const rows = slotRows(slots).filter((drawn) => !drawn.summary);
      places = new Map(rows.map((drawn, place) => [drawn.key, place]));
      PLACES.set(slots, places);
    }
    const place = places.get(row.key);
    return place === undefined ? row.index : firstRow + place;
  };
}

/**
 * The desktop rows cut to a window.
 *
 * @param desktop - The whole desktop body.
 * @param cut - The window, and what its rows are made with.
 */
export function windowedDesktop<TRow>(
  desktop: DesktopTableModel<TRow>,
  cut: WindowCut<TRow>
): DesktopTableModel<TRow> {
  const { window, rowCount } = cut;
  const placeOf = placeReader(desktop.bodySlots ?? [], cut.firstRow);
  const bodySlots = windowBodySlots(
    desktop.bodySlots ?? [],
    window,
    desktop.columnCount,
    cut.measure,
    cut.sections,
    (row) =>
      gridRowAttributes({ enabled: false, windowed: true }, placeOf(row)),
    cut.kept
  );
  return {
    ...desktop,
    attrs:
      window.enabled && desktop.attrs.role !== "treegrid"
        ? { ...desktop.attrs, "aria-rowcount": rowCount }
        : desktop.attrs,
    rows: window.enabled ? slotRows(bodySlots) : desktop.rows,
    bodySlots,
  };
}

/**
 * The phone cards cut to a window.
 *
 * @param mobile - The whole card body.
 * @param cut - The window, and what its cards are made with.
 */
export function windowedCards<TRow>(
  mobile: MobileCardsModel<TRow>,
  cut: WindowCut<TRow>
): MobileCardsModel<TRow> {
  const { window, rowCount } = cut;
  const placeOf = placeReader(mobile.bodySlots ?? [], cut.firstRow);
  const bodySlots = windowBodySlots(
    mobile.bodySlots ?? [],
    window,
    1,
    cut.measure,
    cut.sections,
    (row) => cardPositionAttributes(rowCount, placeOf(row), true),
    cut.kept,
    rowCount,
    cut.lineOf
  );
  return {
    ...mobile,
    rows: window.enabled ? slotRows(bodySlots) : mobile.rows,
    bodySlots,
  };
}
