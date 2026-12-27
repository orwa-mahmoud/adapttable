/**
 * Where a pinned column stays while the others scroll under it, and where the
 * rails beside it do: the expand, reorder, selection and actions cells.
 */
import type { PinOffset, PinSide } from "@adapttable/core";
import {
  desktopChromeMetrics,
  type MeasuredRailWidths,
  observeRailWidths,
  PIN_Z,
  pinnedCellStyle,
  SCROLLED_CELL_STYLE,
} from "@adapttable/core/binding";
import { computed, type ComputedRef, shallowRef, watch } from "vue";

import { type Attrs, elementRef } from "../attrs";
import type { TableRail } from "../useDataTable";

/** What the pins read of the table's layout. */
export interface ColumnPinsInput {
  /** Each pinned column's side. */
  readonly pinned: () => Readonly<Record<string, PinSide>>;
  /** One column's side and inset, cut to the scroll box. */
  readonly offset: (key: string) => PinOffset | undefined;
}

/** What places a table's pinned columns and its rails. */
export interface ColumnPins {
  /** The style of a column's cells while a column is pinned. */
  readonly cellStyle: (
    key: string,
    header: boolean
  ) => ReturnType<typeof pinnedCellStyle> | typeof SCROLLED_CELL_STYLE;
  /**
   * A rail cell's own attributes: sticky past the rails before it while a
   * column is pinned to its edge. A header rail also reports the header, so
   * pinned columns can be placed past the rails' rendered widths.
   */
  readonly railAttrs: (rail: TableRail, header: boolean) => Attrs;
  /** Reserved width, in px, of the rails the header renders. */
  readonly railWidth: ComputedRef<number>;
}

/**
 * Follows the rails while a column is pinned, and places what sticks.
 *
 * @param input - The layout to place.
 */
export function useColumnPins(input: ColumnPinsInput): ColumnPins {
  // Pinned columns sit past the rails at their rendered widths, read from the
  // header while anything is pinned.
  const railHead = shallowRef<Element | null>(null);
  const railWidths = shallowRef<MeasuredRailWidths>({});
  // Booleans, so a layout rebuilt for another reason redraws no rail.
  const pinnedTo = (side: PinSide): ComputedRef<boolean> =>
    computed(() => Object.values(input.pinned()).includes(side));
  const sides = { start: pinnedTo("start"), end: pinnedTo("end") };
  watch(
    [railHead, () => sides.start.value || sides.end.value],
    ([head, pinned], _previous, onCleanup) => {
      if (!head || !pinned) {
        if (Object.keys(railWidths.value).length > 0) railWidths.value = {};
        return;
      }
      onCleanup(
        observeRailWidths(head, (widths) => {
          railWidths.value = widths;
        })
      );
    },
    { flush: "post", immediate: true }
  );
  const metrics = computed(() => {
    const measured = railWidths.value;
    return desktopChromeMetrics({
      expandable: measured.expansion !== undefined,
      showReorder: measured.reorder !== undefined,
      hasSelection: measured.selection !== undefined,
      showActions: measured.actions !== undefined,
      measured,
    });
  });
  // Numbers, so a cell or rail redraws only when its own inset moves.
  const leadStart = computed(() => metrics.value.leads.start);
  const leadEnd = computed(() => metrics.value.leads.end);
  const railInset = (rail: TableRail): ComputedRef<number> =>
    computed(() => metrics.value.railInsets[rail]);
  const railInsets: Readonly<Record<TableRail, ComputedRef<number>>> = {
    expand: railInset("expand"),
    reorder: railInset("reorder"),
    selection: railInset("selection"),
    actions: railInset("actions"),
  };
  // A kit may draw its rail cell as a component; its root is the cell.
  const holdRailHead = elementRef<Element>(
    (cell) => {
      if (cell) railHead.value = cell.closest("thead") ?? cell.parentElement;
    },
    (component) => (component.$el instanceof Element ? component.$el : null)
  );
  return {
    cellStyle: (key, header) =>
      pinnedCellStyle(
        input.offset(key),
        header ? PIN_Z.headerPinned : PIN_Z.body,
        { start: leadStart.value, end: leadEnd.value }
      ) ??
      (Object.keys(input.pinned()).length > 0
        ? SCROLLED_CELL_STYLE
        : undefined),
    railAttrs: (rail, header) => {
      const side = rail === "actions" ? "end" : "start";
      const pinned = sides[side].value;
      const style = pinnedCellStyle(
        pinned ? { side, inset: railInsets[rail].value } : undefined,
        header ? PIN_Z.headerPinned : PIN_Z.body
      );
      // Only what applies, so an unpinned rail renders exactly as the kit
      // draws it.
      const attrs: Record<string, unknown> = {};
      if (header) attrs.ref = holdRailHead;
      if (pinned) attrs["data-pinned"] = side;
      if (style) attrs.style = style;
      return attrs;
    },
    railWidth: computed(() => metrics.value.extraMinWidth),
  };
}
