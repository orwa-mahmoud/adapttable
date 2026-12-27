/**
 * What a table with a live column layout draws that a table on its declared
 * columns does not: pinned columns, resize handles, and widths measured from
 * the content. The
 * layout carries it, so a table without a layout feature never loads it.
 */
import { autoSizeColumns, type PinOffset } from "@adapttable/core";
import {
  columnResizeHandleProps,
  fittedPinOffset,
  PIN_Z,
  type PinnedCellStyle,
  pinnedCellStyle,
  SCROLLED_CELL_STYLE,
} from "@adapttable/core/binding";

import type { Attrs } from "../attrContracts";

/**
 * Draws a live column layout.
 *
 * @public
 */
export interface ColumnLayoutDrawing {
  /** The pins that fit the scroll box; the ones that would cover stand down. */
  readonly fittedPins: typeof fittedPinOffset;
  /** A cell's sticky style, at the header's layer or the body's. */
  readonly pinStyle: (
    offset: PinOffset | undefined,
    pinned: Readonly<Record<string, unknown>>,
    header: boolean
  ) => PinnedCellStyle | typeof SCROLLED_CELL_STYLE | undefined;
  /**
   * A pinned cell's attributes, shifted past the leading rails. Absent on a
   * table that draws its own markup.
   */
  readonly pastRails?: (attrs: Attrs) => Attrs;
  /**
   * The props of the handle that resizes a column. Absent on a table that
   * draws its own markup.
   */
  readonly resizeHandle?: typeof columnResizeHandleProps;
  /** Sizes columns to their rendered content. */
  readonly autoSize: typeof autoSizeColumns;
}

/** The shifted record of each pinned cell's own record. */
const SHIFTED = new WeakMap<Attrs, Attrs>();

/**
 * The pin offset counts data columns only; the rails sit in front of them.
 */
function pastRails(attrs: Attrs): Attrs {
  const held = SHIFTED.get(attrs);
  if (held !== undefined) return held;
  const style = attrs.style;
  if (typeof style !== "object" || style === null) return attrs;
  const record = style as Record<string, unknown> & {
    insetInlineStart?: unknown;
  };
  const inset = record.insetInlineStart;
  if (typeof inset !== "number") return attrs;
  const shifted = {
    ...attrs,
    style: {
      ...record,
      insetInlineStart: `calc(var(--at-start-lead, 0px) + ${String(inset)}px)`,
    },
  };
  SHIFTED.set(attrs, shifted);
  return shifted;
}

const pinStyle: ColumnLayoutDrawing["pinStyle"] = (offset, pinned, header) =>
  pinnedCellStyle(offset, header ? PIN_Z.headerPinned : PIN_Z.body) ??
  (Object.keys(pinned).length > 0 ? SCROLLED_CELL_STYLE : undefined);

/** What `injectDataTable` draws a layout with, for markup of the host's own. */
export const HEADLESS_LAYOUT_DRAWING: ColumnLayoutDrawing = {
  fittedPins: fittedPinOffset,
  pinStyle,
  autoSize: autoSizeColumns,
};

/**
 * What `AdaptDesktopStructure` draws a layout with. The layout features bring
 * it.
 */
export const COLUMN_LAYOUT_DRAWING: ColumnLayoutDrawing = {
  fittedPins: fittedPinOffset,
  pinStyle,
  autoSize: autoSizeColumns,
  pastRails,
  resizeHandle: columnResizeHandleProps,
};
