import {
  type DesktopTableModel,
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
  firstWindow,
  gridRowCount,
  VIRTUAL_OVERSCAN,
  type VirtualizeInput,
} from "@adapttable/core/binding";
import {
  type CardLine,
  cardLineEstimate,
  cardLineOf,
  cardLineOverscan,
  cardLineWindow,
  columnScrollTarget,
  columnWindowPlan,
  coreVirtualize,
  EndReachedLatch,
  keyedWindow,
  lastCardLineItem,
  measureWindowScrollMargin,
  observeTablePrint,
  planCardLines,
  readColumnViewport,
  RowPairMeasureController,
} from "@adapttable/core/window";
import type { FeatureMountContext, StaticTableFeature } from "@adapttable/vue";
import { type VirtualItem } from "@tanstack/virtual-core";
import {
  computed,
  type ComputedRef,
  onScopeDispose,
  shallowRef,
  triggerRef,
  watch,
  watchEffect,
} from "vue";

import { useFeatureNotice } from "../features/featureNotices";
import type { TableBodyProjection } from "../layout/modelChannels";
import {
  projectedRowOpen,
  projectedRowSpans,
  projectHeadlessRows,
} from "../rows/headlessRowsModel";
import { scheduleTick } from "../scheduleTick";
import {
  bodySections,
  slotRows,
  slotSizing,
  windowedCards,
  windowedDesktop,
  type WindowedRows,
  windowEntrySize,
  type WindowSizeOptions,
} from "./bodyWindowSlots";
import { useCardGrid } from "./cardGrid";
import { useVirtualizerPair } from "./virtualizerPair";
import { VirtualRowRefs } from "./virtualRowRefs";
export { windowBodySlots, type WindowedRows } from "./bodyWindowSlots";
export type VirtualizeOptions = VirtualizeInput &
  (boolean | { readonly maxHeight?: number });
export interface BodyWindowModel<TRow> {
  readonly projection: TableBodyProjection<TRow>;
  readonly logicalRows: readonly TableRowModel<TRow>[];
  readonly scrollToRow: (rowId: string) => void;
  readonly scrollToColumn: (columnKey: string) => void;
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
      context.options.value as WindowSizeOptions & {
        virtualize?: boolean;
        virtualizeColumns?: boolean;
        virtualScrollMargin?: number;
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
  // Read only for a drawn row: a body that is not cut asks for none.
  const places = computed(
    () => new Map(logicalRows.value.map((row, place) => [row.key, place]))
  );
  /** A row's place in the dataset, as the reader meets it. */
  const placeOf = (row: TableRowModel<TRow>): number => {
    const place = places.value.get(row.key);
    return place === undefined
      ? row.index
      : context.table.windowStart.value + place;
  };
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
  useFeatureNotice(
    context,
    "virtualize-paged",
    "one-page",
    () =>
      options.value.virtualize === true &&
      context.source.value.paginationMode === "paged" &&
      context.table.labels.value.noticeVirtualizePaged
  );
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
            if (value) context.drawNow?.();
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
  // Whether the live virtualizer has been given this table's rows. A window
  // mounted over a table already on screen is drawn once before that.
  const reported = shallowRef(false);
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
      const slots = scrollSlots.value;
      const overscan = options.value.virtualOverscan ?? VIRTUAL_OVERSCAN;
      const { estimate, key } = slotSizing(
        slots,
        windowEntrySize(options.value, cards)
      );
      if (!cards)
        return {
          count: slots.length,
          estimate,
          key,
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
        scheduleTick(() => {
          for (const pending of measurements.splice(0))
            pairs.attach(...pending);
        });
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
      if (enabled.value) reported.value = true;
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
  const keptColumns: ColumnCutRows<TRow> = new WeakMap();
  const model: ComputedRef<BodyWindowModel<TRow>> = computed(() => {
    refs.begin();
    const { estimate, count, overscan, lines } = sizing.value;
    // Until the table is live and measured — the first client render, a
    // server render, the pass that mounts a window over rows already on
    // screen — a requested window holds the first rows that fit: not every
    // row of the body, and not an empty body that would drop those rows.
    let window: KeyedVirtualization;
    if (printing.value) {
      window = { enabled: false, indices: [], paddingTop: 0, paddingBottom: 0 };
    } else if (requested.value && !(enabled.value && reported.value)) {
      // A fixed height where none is given keeps the server render and the
      // client's first render the same.
      const { maxHeight } = options.value;
      window = firstWindow({
        count,
        estimate,
        overscan,
        viewport: typeof maxHeight === "number" ? maxHeight : undefined,
      });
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
    const windowedRows = cards
      ? undefined
      : windowedDesktop(body.value.desktop, {
          window,
          rowCount,
          placeOf,
          measure: (index, detail, key) =>
            refs.ref("desktop", key, index, detail ? "detail" : "row"),
          sections: desktopSections.value,
          kept: keptRows,
        });
    const cardRows = cards
      ? windowedCards(body.value.mobile, {
          window,
          rowCount,
          placeOf,
          measure: (index, _detail, key) => {
            const line = lineStart(index);
            return line === undefined
              ? undefined
              : refs.ref("mobile", key, line, "row");
          },
          sections: mobileSections.value,
          kept: keptCards,
          lineOf: lineStart,
        })
      : undefined;
    refs.finish();
    const desktopColumns = windowedRows
      ? windowBodyColumns(windowedRows, {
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
            level.some((cell) => cell.kind === "group" && cell.cell.collapsible)
          ),
          kept: keptColumns,
        })
      : body.value.desktop;
    return {
      logicalRows: logicalRows.value,
      projection: {
        desktop: desktopColumns,
        // A getter: the cards of a table drawing rows are built only if
        // something asks for them.
        get mobile() {
          return cardRows ?? body.value.mobile;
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
  // A layout of the host's own prints whole too.
  const makeKeyedWindow = (input: KeyedWindowInput) =>
    useKeyedWindow(input, () => printing.value);
  watchEffect(() => context.state.set(keyedWindowKey(), makeKeyedWindow), {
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
 *
 * @param input - The list and where it scrolls.
 * @param printing - Whether the page is being printed: the window then holds
 *   every entry.
 */
export function useKeyedWindow(
  input: KeyedWindowInput,
  printing: () => boolean = () => false
): {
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
        overscan: input.overscan() ?? VIRTUAL_OVERSCAN,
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
      !printing() &&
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
      enabled: active.value && !printing(),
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

/** The rows cut to a column window, by the row each was cut from. */
type ColumnCutRows<TRow> = WeakMap<
  TableRowModel<TRow>,
  { readonly keys: readonly string[]; readonly row: TableRowModel<TRow> }
>;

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
    /**
     * The rows an earlier pass cut. Given the same map on every pass, a row
     * keeps its model while the window holds the same columns.
     */
    readonly kept?: ColumnCutRows<TRow>;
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
  const cutKeys = plan.columns.map((column) => column.key);
  const row = (value: TableRowModel<TRow>): TableRowModel<TRow> => {
    const known = options.kept?.get(value);
    if (
      known?.keys.length === cutKeys.length &&
      known.keys.every((key, index) => key === cutKeys[index])
    )
      return known.row;
    const cut: TableRowModel<TRow> = {
      ...value,
      cells: plan.columns.flatMap((column) => {
        const cell = value.cells.find(
          (candidate) => candidate.key === column.key
        );
        return cell ? [cell] : [];
      }),
    };
    options.kept?.set(value, { keys: cutKeys, row: cut });
    return cut;
  };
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
