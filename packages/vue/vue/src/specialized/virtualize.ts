import {
  type DesktopTableModel,
  type TableBodySlot,
  type TableRowModel,
} from "../layout/tableModels";
import {
  type KeyedWindowInput,
  keyedWindowKey,
  type KeyedWindowModel,
} from "../views/contracts";
import { bodyWindowModelKey } from "./contracts";
export { bodyWindowModelKey } from "./contracts";
/** A final window over the single logical body projection. */
import { type KeyedVirtualization } from "@adapttable/core";
import {
  type AssemblyFns,
  CARD_LINE_ATTRIBUTE,
  type CardLine,
  cardLineEstimate,
  cardLineOf,
  cardLineOverscan,
  cardLineWindow,
  cardPositionAttributes,
  columnScrollTarget,
  columnWindowPlan,
  coreVirtualize,
  DEFAULT_CARD_SIZE_PX,
  EndReachedLatch,
  gridRowAttributes,
  gridRowCount,
  keyedWindow,
  lastCardLineItem,
  measureWindowScrollMargin,
  observeTablePrint,
  planCardLines,
  readColumnViewport,
  RowPairMeasureController,
  type VirtualizeInput,
} from "@adapttable/core/binding";
import type { FeatureMountContext, StaticTableFeature } from "@adapttable/vue";
import { type VirtualItem } from "@tanstack/virtual-core";
import {
  computed,
  type ComputedRef,
  nextTick,
  onScopeDispose,
  shallowRef,
  triggerRef,
  watch,
  watchEffect,
} from "vue";

import type { ElementRef } from "../attrs";
import type { TableBodyProjection } from "../layout/modelChannels";
import {
  projectedRowHeight,
  projectedRowOpen,
  projectedRowPinned,
  projectedRowSpans,
  projectHeadlessRows,
} from "../rows/headlessRowsModel";
import { useCardGrid } from "./cardGrid";
import { useVirtualizerPair } from "./virtualizerPair";
import { VirtualRowRefs } from "./virtualRowRefs";
export type VirtualizeOptions = VirtualizeInput &
  (boolean | { readonly maxHeight?: number });
export interface BodyWindowModel<TRow> {
  readonly projection: TableBodyProjection<TRow>;
  readonly logicalRows: readonly TableRowModel<TRow>[];
  readonly scrollToRow: (rowId: string) => void;
  readonly scrollToColumn: (columnKey: string) => void;
}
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
function bodySections<TRow>(slots: readonly TableBodySlot<TRow>[]) {
  const firstScroll = slots.findIndex((slot) => !pinned(slot));
  return {
    before:
      firstScroll < 0 ? slots : slots.slice(0, firstScroll).filter(pinned),
    scroll: slots.filter((slot) => !pinned(slot)),
    after: firstScroll < 0 ? [] : slots.slice(firstScroll).filter(pinned),
  };
}
function slotRows<TRow>(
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
  readonly wiring: TableRowModel<TRow>;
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
    // The refs are compared too: an owner that left and came back hands out
    // new ones for the same key and index.
    if (
      known?.index === index &&
      known.stamp === stamp &&
      known.row === row &&
      known.detail === detail &&
      known.line === line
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
          ...rowAria?.(base),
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
    kept.set(base, { index, stamp, row, detail, line, wiring });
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
/**
 * The viewport a page-scrolled window assumes before it can measure one. A
 * fixed height keeps the server render and the client's first render the same.
 */
const INITIAL_VIEWPORT = 800;

/**
 * The first rows a viewport of this height shows, plus the overscan, with the
 * rest of the body as padding below them.
 */
function initialWindow(
  count: number,
  estimate: (index: number) => number,
  viewport: number,
  overscan: number
): KeyedVirtualization {
  const indices: number[] = [];
  let height = 0;
  while (indices.length < count && height < viewport) {
    height += estimate(indices.length);
    indices.push(indices.length);
  }
  for (let extra = 0; extra < overscan && indices.length < count; extra++)
    indices.push(indices.length);
  let paddingBottom = 0;
  for (let index = indices.length; index < count; index++)
    paddingBottom += estimate(index);
  return { enabled: true, indices, paddingTop: 0, paddingBottom };
}

function useVirtualizedBody<TRow>(context: FeatureMountContext<TRow>): void {
  let disposed = false;
  const printing = shallowRef(false);
  const body = context.bodyProjection;
  if (!body)
    throw new Error(
      "AdaptTable: virtualization requires the shared logical body projection."
    );
  const options = computed(
    () =>
      context.options.value as {
        virtualize?: boolean;
        virtualizeColumns?: boolean;
        estimateRowSize?: number;
        estimateCardSize?: number;
        virtualOverscan?: number;
        virtualScrollMargin?: number;
        maxHeight?: number | string;
      }
  );
  const mobile = context.table.isMobile;
  const allSlots = computed(
    () =>
      (mobile.value ? body.value.mobile : body.value.desktop).bodySlots ?? []
  );
  const desktopSections = computed(() =>
    bodySections(body.value.desktop.bodySlots ?? [])
  );
  const mobileSections = computed(() =>
    bodySections(body.value.mobile.bodySlots ?? [])
  );
  const scrollSlots = computed(
    () => (mobile.value ? mobileSections.value : desktopSections.value).scroll
  );
  const logicalRows = computed(() =>
    slotRows(allSlots.value).filter((row) => !row.summary)
  );
  // The projection knows each row's spans from the body geometry, so this
  // check does not build the cells of rows that will never be drawn.
  const hasSpan = computed(() =>
    allSlots.value.some(
      (slot) =>
        slot.kind === "row" &&
        (projectedRowSpans(slot.wiring) ??
          slot.wiring.cells.some((cell) => Number(cell.attrs.rowspan ?? 1) > 1))
    )
  );
  const requested = computed(
    () =>
      options.value.virtualize !== false &&
      !hasSpan.value &&
      (context.source.value.paginationMode !== "paged" ||
        allSlots.value.some((slot) => slot.kind === "group") ||
        body.value.desktop.attrs.role === "treegrid")
  );
  const enabled = computed(() => context.active.value && requested.value);
  // A card list scrolls a line at a time: several cards share a line where
  // the list is wide enough, so the window counts lines.
  const grid = useCardGrid({
    enabled: () => enabled.value && mobile.value,
    root: () => context.root.value,
    drawn: () =>
      scrollSlots.value.length > 0 ? context.table.bodyRegion.value : "none",
  });
  const columnsWindowed = computed(
    () => options.value.virtualizeColumns === true && !mobile.value
  );
  // The scroll box geometry feeds the row window's scroll margin and the
  // column window. A table that windows neither does not read layout for it.
  const measuring = computed(
    () => context.active.value && (enabled.value || columnsWindowed.value)
  );
  const elementMode = computed(() => options.value.maxHeight !== undefined);
  const element = computed(
    () =>
      context.root.value?.querySelector<HTMLElement>(
        '[data-adapttable-part="scroll-box"]'
      ) ?? null
  );
  watch(
    [element, context.active],
    ([node, active], _old, cleanup) => {
      const owner = node?.ownerDocument.defaultView;
      if (!owner || !active) return;
      cleanup(
        observeTablePrint(
          owner,
          () => node,
          (value) => {
            printing.value = value;
          }
        )
      );
    },
    { immediate: true, flush: "post" }
  );
  const viewport = shallowRef({ start: 0, width: 0 });
  const measuredMargin = shallowRef(0);
  const injectedWidths = shallowRef({ leadingWidth: 0, trailingWidth: 0 });
  watch(
    [element, measuring, mobile, () => context.table.columns.value],
    ([node, measure], _old, cleanup) => {
      if (!node || !measure || typeof window === "undefined") return;
      const read = () => {
        if (disposed) return;
        const next = readColumnViewport(node);
        if (
          next.start !== viewport.value.start ||
          next.width !== viewport.value.width
        )
          viewport.value = next;
        const nextMargin = measureWindowScrollMargin(node);
        if (nextMargin !== measuredMargin.value)
          measuredMargin.value = nextMargin;
        const leadingWidth = [
          ...node.querySelectorAll(
            '[data-adapttable-part="expand-header"], [data-adapttable-part="selection-header"], [data-adapttable-part="reorder-header"]'
          ),
        ].reduce(
          (width, control) => width + control.getBoundingClientRect().width,
          0
        );
        const bounds = node.getBoundingClientRect();
        const trailingWidth = [
          ...node.querySelectorAll('[data-adapttable-part="actions-header"]'),
        ].reduce((width, control) => {
          const rect = control.getBoundingClientRect();
          return (
            width +
            Math.max(
              0,
              Math.min(rect.right, bounds.right) -
                Math.max(rect.left, bounds.left)
            )
          );
        }, 0);
        if (
          leadingWidth !== injectedWidths.value.leadingWidth ||
          trailingWidth !== injectedWidths.value.trailingWidth
        )
          injectedWidths.value = { leadingWidth, trailingWidth };
      };
      // One read per frame, however many signals arrive in it.
      let pending: number | undefined;
      const schedule = () => {
        pending ??= requestAnimationFrame(() => {
          pending = undefined;
          read();
        });
      };
      node.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
      const observer =
        typeof ResizeObserver === "undefined"
          ? undefined
          : new ResizeObserver(schedule);
      observer?.observe(node);
      observer?.observe(document.documentElement);
      // What can move or resize the table: its own content (header controls
      // that come and go), and each ancestor's attributes and direct children
      // (visibility, a style that shifts it, content inserted above it).
      // Changes elsewhere in the page cannot, so they are not watched.
      const mutation =
        typeof MutationObserver === "undefined"
          ? undefined
          : new MutationObserver(schedule);
      const attributeFilter = ["style", "class", "hidden"];
      mutation?.observe(node, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter,
      });
      for (
        let ancestor = node.parentElement;
        ancestor !== null;
        ancestor = ancestor.parentElement
      ) {
        mutation?.observe(ancestor, {
          childList: true,
          attributes: true,
          attributeFilter,
        });
      }
      read();
      cleanup(() => {
        if (pending !== undefined) cancelAnimationFrame(pending);
        node.removeEventListener("scroll", schedule);
        window.removeEventListener("resize", schedule);
        observer?.disconnect();
        mutation?.disconnect();
      });
    },
    { immediate: true, flush: "post" }
  );
  const items = shallowRef<readonly VirtualItem[]>([]);
  // The virtualizer asks for every row's size and key again after each
  // measurement, so both are plain tables built once per body, not reactive
  // reads per row.
  const sizing = computed(
    (): {
      /** What the virtualizer counts: slots, or the lines of a card list. */
      readonly count: number;
      readonly estimate: (index: number) => number;
      readonly key: (index: number) => string | number;
      readonly overscan: number;
      readonly gap: number;
      /** The lines of a card list; absent, the window counts slots. */
      readonly lines: readonly CardLine[] | undefined;
    } => {
      const cards = mobile.value;
      const fallback = cards
        ? (options.value.estimateCardSize ?? DEFAULT_CARD_SIZE_PX)
        : (options.value.estimateRowSize ?? 56);
      const overscan = options.value.virtualOverscan ?? 5;
      const slots = scrollSlots.value;
      const sizes = new Float64Array(slots.length);
      const keys = new Array<string>(slots.length);
      slots.forEach((slot, index) => {
        const measured =
          slot.kind === "row" ? explicitHeight(slot.wiring) : Number.NaN;
        sizes[index] =
          Number.isFinite(measured) && measured > 0 ? measured : fallback;
        keys[index] = slot.key;
      });
      const estimate = (index: number): number => sizes[index] ?? fallback;
      if (!cards)
        return {
          count: slots.length,
          estimate,
          key: (index) => keys[index] ?? index,
          overscan,
          gap: 0,
          lines: undefined,
        };
      // A tree draws one card to a line: the indent shows the hierarchy.
      const perLine =
        body.value.mobile.oneCardPerLine === true ? 1 : grid.value.perLine;
      // What is not a card takes a whole line, and so does an open card.
      const lines = planCardLines(
        slots.map((slot) => ({
          key: slot.key,
          full: slot.kind !== "row" || projectedRowOpen(slot.wiring) === true,
        })),
        perLine
      );
      return {
        count: lines.length,
        estimate: cardLineEstimate(lines, estimate),
        key: (index) => lines[index]?.key ?? index,
        overscan: cardLineOverscan(overscan, perLine),
        gap: grid.value.gap,
        lines,
      };
    }
  );
  // The pair measurer and the row refs exist before the virtualizers: the
  // pair connects the measurer as soon as the table is live.
  const pairs = new RowPairMeasureController((index, size) =>
    pair.current().resizeItem(index, size)
  );
  // Measure once Vue has applied the row refs and the rest of the DOM patch.
  // Keep the attachment order when a node moves between window positions.
  const measurements: Parameters<RowPairMeasureController["attach"]>[] = [];
  const refs = new VirtualRowRefs(
    (...attachment) => {
      if (disposed) {
        pairs.attach(...attachment);
        return;
      }
      if (measurements.length === 0) {
        nextTick()
          .then(() => {
            for (const pending of measurements.splice(0))
              pairs.attach(...pending);
          })
          .catch(() => undefined);
      }
      measurements.push(attachment);
    },
    () => enabled.value && !disposed,
    () => (mobile.value ? "mobile" : "desktop")
  );
  const pair = useVirtualizerPair({
    settings: () => ({
      count: sizing.value.count,
      estimateSize: sizing.value.estimate,
      getItemKey: sizing.value.key,
      overscan: sizing.value.overscan,
      gap: sizing.value.gap,
    }),
    enabled: () => enabled.value,
    elementMode: () => elementMode.value,
    scrollElement: () => element.value,
    scrollMargin: () =>
      options.value.virtualScrollMargin ?? measuredMargin.value,
    active: context.active,
    isDisposed: () => disposed,
    onChange: () => {
      items.value = pair.current().getVirtualItems();
      triggerRef(items);
    },
    afterUpdate: () => {
      items.value = pair.current().getVirtualItems();
    },
    connect: () => pairs.connect(),
  });
  const current = pair.current;
  let endLatch = new EndReachedLatch();
  watch(
    () => context.source.value.tableEngine,
    () => {
      endLatch = new EndReachedLatch();
    }
  );
  // The end of the list is counted in slots: a page that only fills the last
  // line of cards leaves the line count as it was, so the slot count is
  // watched too.
  watch(
    [
      items,
      enabled,
      () => context.table.canLoadMore.value,
      () => scrollSlots.value.length,
    ],
    () => {
      const last = items.value.at(-1)?.index;
      const { lines } = sizing.value;
      if (
        !printing.value &&
        context.table.canLoadMore.value &&
        endLatch.check(
          enabled.value,
          scrollSlots.value.length,
          lines ? lastCardLineItem(lines, last) : last
        )
      )
        context.table.loadMore();
    }
  );
  const keptRows: WindowedRows<TRow> = new WeakMap();
  const keptCards: WindowedRows<TRow> = new WeakMap();
  const model: ComputedRef<BodyWindowModel<TRow>> = computed(() => {
    refs.begin();
    const { estimate, count, overscan, lines } = sizing.value;
    const initialHeight =
      typeof options.value.maxHeight === "number"
        ? options.value.maxHeight
        : INITIAL_VIEWPORT;
    // Until the table is live and measured — the first client render, a
    // server render — a requested window holds the first rows that fit, not
    // every row of the body.
    let window: KeyedVirtualization;
    if (printing.value) {
      window = { enabled: false, indices: [], paddingTop: 0, paddingBottom: 0 };
    } else if (requested.value && !enabled.value) {
      window = initialWindow(count, estimate, initialHeight, overscan);
    } else {
      window = keyedWindow({
        enabled: enabled.value,
        count,
        virtualizer: current(),
        items: items.value,
        estimateSize: estimate,
      });
    }
    // A window over lines of cards is handed on as the cards on them.
    if (lines && window.enabled) window = cardLineWindow(lines, window);
    // The line a slot begins, if it begins one: its first card is the one
    // measured, at the line's own place in the window.
    const lineStart = (index: number): number | undefined => {
      if (!lines) return undefined;
      const line = cardLineOf(lines, index);
      return lines[line]?.start === index ? line : undefined;
    };
    const rowCount = gridRowCount(context.source.value);
    // Only the surface on screen is cut to the window: the other one is not
    // drawn, and building it would build every card beside every row.
    const cards = mobile.value;
    const desktopSlots = cards
      ? undefined
      : windowBodySlots(
          body.value.desktop.bodySlots ?? [],
          window,
          body.value.desktop.columnCount,
          (index, detail, key) =>
            refs.ref("desktop", key, index, detail ? "detail" : "row"),
          desktopSections.value,
          (row) =>
            gridRowAttributes({ enabled: false, windowed: true }, row.index),
          keptRows
        );
    const mobileSlots = cards
      ? windowBodySlots(
          body.value.mobile.bodySlots ?? [],
          window,
          1,
          (index, _detail, key) => {
            const line = lineStart(index);
            return line === undefined
              ? undefined
              : refs.ref("mobile", key, line, "row");
          },
          mobileSections.value,
          (row) => cardPositionAttributes(rowCount, row.index, true),
          keptCards,
          rowCount,
          lineStart
        )
      : undefined;
    refs.finish();
    const desktop = body.value.desktop;
    const desktopColumns = desktopSlots
      ? windowBodyColumns(
          {
            ...desktop,
            attrs:
              window.enabled && desktop.attrs.role !== "treegrid"
                ? { ...desktop.attrs, "aria-rowcount": rowCount }
                : desktop.attrs,
            rows: window.enabled ? slotRows(desktopSlots) : desktop.rows,
            bodySlots: desktopSlots,
          },
          {
            enabled: !printing.value && columnsWindowed.value,
            viewport: viewport.value,
            widths: context.table.columnWidths.value,
            pinnedKeys: new Set(
              Object.keys(context.table.layout.value.state.pinned)
            ),
            pinnedSides: context.table.layout.value.state.pinned,
            ...injectedWidths.value,
            collapsedGroups: context.table.layout.value.state.collapsedGroups,
            groupedHeaderPlan: context.table.groupedHeaderPlan.value,
            collapsible: context.table.headerPlan.value?.some((level) =>
              level.some(
                (cell) => cell.kind === "group" && cell.cell.collapsible
              )
            ),
          }
        )
      : desktop;
    return {
      logicalRows: logicalRows.value,
      projection: {
        desktop: desktopColumns,
        // A getter: the cards of a table drawing rows are built only if
        // something asks for them.
        get mobile() {
          const all = body.value.mobile;
          return mobileSlots
            ? {
                ...all,
                rows: window.enabled ? slotRows(mobileSlots) : all.rows,
                bodySlots: mobileSlots,
              }
            : all;
        },
      },
      scrollToColumn: (columnKey) => {
        if (
          disposed ||
          !context.active.value ||
          !options.value.virtualizeColumns ||
          mobile.value ||
          !element.value
        )
          return;
        const start = columnScrollTarget({
          columns: context.table.columns.value,
          columnKey,
          viewport: readColumnViewport(element.value),
          ...injectedWidths.value,
          widths: context.table.columnWidths.value,
          pinnedKeys: new Set(
            Object.keys(context.table.layout.value.state.pinned)
          ),
        });
        if (start === undefined) return;
        element.value.scrollLeft =
          context.table.dir.value === "rtl" ? -start : start;
        viewport.value = readColumnViewport(element.value);
      },
      scrollToRow: (rowId) => {
        const index = scrollSlots.value.findIndex(
          (slot) => slot.kind === "row" && slot.wiring.key === rowId
        );
        // The window counts lines of cards; a row is found on its line.
        const target = lines && index >= 0 ? cardLineOf(lines, index) : index;
        if (enabled.value && target >= 0)
          current().scrollToIndex(target, { align: "auto" });
      },
    };
  });
  watchEffect(
    () => context.state.set(bodyWindowModelKey<TRow>(), model.value),
    { flush: "sync" }
  );
  watchEffect(() => context.state.set(keyedWindowKey(), useKeyedWindow), {
    flush: "sync",
  });
  onScopeDispose(() => {
    disposed = true;
    measurements.length = 0;
    refs.dispose();
    pair.dispose();
  });
}

/**
 * A window over a keyed list — the lines of a custom view layout — on the
 * same virtualizers the table body uses. Call it in an effect scope; stopping
 * the scope releases it.
 */
export function useKeyedWindow(input: KeyedWindowInput): {
  readonly value: KeyedWindowModel;
} {
  let disposed = false;
  const items = shallowRef<readonly VirtualItem[]>([]);
  const active = computed(() => input.active());
  const pair = useVirtualizerPair({
    settings: () => {
      const keys = input.keys();
      return {
        count: keys.length,
        estimateSize: () => input.estimateSize(),
        getItemKey: (index: number) => keys[index] ?? index,
        overscan: input.overscan() ?? 5,
      };
    },
    enabled: () => input.active(),
    elementMode: input.elementMode,
    scrollElement: input.scrollElement,
    scrollMargin: input.scrollMargin,
    active,
    isDisposed: () => disposed,
    onChange: () => {
      items.value = pair.current().getVirtualItems();
      triggerRef(items);
    },
    afterUpdate: () => {
      items.value = pair.current().getVirtualItems();
    },
  });
  // The end of the list is counted in items: where a key stands for a line
  // of rows, a page that only fills the last line leaves the key count as it
  // was, so the item count is watched too.
  const endLatch = new EndReachedLatch();
  watch([items, active, () => input.itemCount?.()], () => {
    const last = items.value.at(-1)?.index;
    const itemCount = input.itemCount?.();
    if (
      endLatch.check(
        active.value,
        itemCount ?? input.keys().length,
        last === undefined || itemCount === undefined
          ? last
          : (input.lastItemOf?.(last) ?? last)
      )
    )
      input.onEndReached?.();
  });
  onScopeDispose(() => {
    disposed = true;
    pair.dispose();
  });
  return computed(() => ({
    ...keyedWindow({
      enabled: active.value,
      count: input.keys().length,
      virtualizer: pair.current(),
      items: items.value,
      estimateSize: input.estimateSize(),
    }),
    scrollToIndex: (index: number) =>
      pair.current().scrollToIndex(index, { align: "center" }),
  }));
}
export function virtualize(
  options: VirtualizeOptions = true
): StaticTableFeature {
  const base = coreVirtualize(options);
  return {
    ...base,
    apply: (input) => ({
      ...base.apply?.(input),
      bodyModel: projectHeadlessRows,
    }),
    mount: useVirtualizedBody,
  };
}

/** The neutral logical column window, preserving the already-built cell model. */
export function windowBodyColumns<TRow>(
  desktop: DesktopTableModel<TRow>,
  options: {
    readonly enabled: boolean;
    readonly viewport: { readonly start: number; readonly width: number };
    readonly widths?: Readonly<Record<string, number>>;
    readonly pinnedKeys?: ReadonlySet<string>;
    readonly pinnedSides?: Readonly<Record<string, "start" | "end">>;
    readonly leadingWidth?: number;
    readonly trailingWidth?: number;
    readonly collapsedGroups?: readonly string[];
    readonly collapsible?: boolean;
    /** The planner the `columnGroups` feature supplies; absent, one flat header row. */
    readonly groupedHeaderPlan?: AssemblyFns<TRow>["groupedHeaderPlan"];
  }
): DesktopTableModel<TRow> {
  // Only a column window needs to know about spans; asking every row for its
  // cells otherwise builds cells for rows that are never drawn.
  const hasSpans =
    options.enabled &&
    (desktop.bodySlots ?? []).some(
      (slot) =>
        slot.kind === "row" &&
        slot.wiring.cells.some(
          (cell) =>
            Number(cell.attrs.colspan ?? 1) > 1 ||
            Number(cell.attrs.rowspan ?? 1) > 1
        )
    );
  const plan = columnWindowPlan({
    columns: desktop.headers.map((header) => header.column),
    ...options,
    enabled: options.enabled && !hasSpans,
  });
  if (!plan.enabled) return desktop;
  const keys = new Set(plan.columns.map((column) => column.key));
  const row = (value: TableRowModel<TRow>): TableRowModel<TRow> => ({
    ...value,
    cells: plan.columns.flatMap((column) => {
      const cell = value.cells.find(
        (candidate) => candidate.key === column.key
      );
      return cell ? [cell] : [];
    }),
  });
  const count =
    desktop.columnCount - desktop.headers.length + plan.columns.length + 2;
  return {
    ...desktop,
    headers: plan.columns.flatMap((column) => {
      const header = desktop.headers.find(
        (candidate) => candidate.key === column.key
      );
      return header ? [header] : [];
    }),
    rows: desktop.rows.map(row),
    columnCount: count,
    headerPlan:
      options.groupedHeaderPlan?.(
        plan.columns,
        options.collapsedGroups,
        options.collapsible
      ) ?? null,
    columnSpacers: { start: plan.paddingStart, end: plan.paddingEnd },
    bodySlots: desktop.bodySlots?.map((slot) => {
      if (slot.kind === "row") return { ...slot, wiring: row(slot.wiring) };
      if (slot.kind === "group" && slot.model)
        return {
          ...slot,
          model: {
            ...slot.model,
            columns: plan.columns.filter((column) => keys.has(column.key)),
            leadingColumns: slot.model.leadingColumns + 1,
            trailingColumns: slot.model.trailingColumns + 1,
          },
        };
      if (slot.kind === "extra" || slot.kind === "virtualPad")
        return { ...slot, colSpan: count };
      return slot;
    }),
  };
}
