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
  cardPositionAttributes,
  columnScrollTarget,
  columnWindowPlan,
  coreVirtualize,
  EndReachedLatch,
  gridRowAttributes,
  gridRowCount,
  type AssemblyFns,
  keyedWindow,
  measureWindowScrollMargin,
  observeTablePrint,
  readColumnViewport,
  RowPairMeasureController,
  type VirtualizeInput,
} from "@adapttable/core/binding";
import type { FeatureMountContext, StaticTableFeature } from "@adapttable/vue";
import {
  elementScroll,
  observeElementOffset,
  observeElementRect,
  observeWindowOffset,
  observeWindowRect,
  type VirtualItem,
  Virtualizer,
  windowScroll,
} from "@tanstack/virtual-core";
import {
  computed,
  type ComputedRef,
  nextTick,
  onScopeDispose,
  type Ref,
  shallowRef,
  triggerRef,
  watch,
  watchEffect,
} from "vue";

import type { TableBodyProjection } from "../layout/modelChannels";
import {
  projectedRowHeight,
  projectedRowPinned,
  projectedRowSpans,
  projectHeadlessRows,
} from "../rows/headlessRowsModel";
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
export function windowBodySlots<TRow>(
  slots: readonly TableBodySlot<TRow>[],
  window: KeyedVirtualization,
  columnCount: number,
  measure: (
    index: number,
    detail: boolean,
    key: string
  ) => (node: Element | null) => void,
  sections = bodySections(slots),
  rowAria?: (row: TableRowModel<TRow>) => TableRowModel<TRow>["attrs"]
): readonly TableBodySlot<TRow>[] {
  if (!window.enabled) return slots;
  const { before, scroll, after } = sections;
  const describePinned = (slot: TableBodySlot<TRow>): TableBodySlot<TRow> => {
    if (!rowAria || slot.kind !== "row" || slot.wiring.summary) return slot;
    return {
      ...slot,
      wiring: {
        ...slot.wiring,
        attrs: { ...slot.wiring.attrs, ...rowAria(slot.wiring) },
      },
    };
  };
  const visible = window.indices.flatMap((index): TableBodySlot<TRow>[] => {
    const slot = scroll[index];
    if (!slot) return [];
    const attrs = { "data-index": index, ref: measure(index, false, slot.key) };
    return [
      slot.kind === "row"
        ? {
            ...slot,
            wiring: {
              ...slot.wiring,
              attrs: {
                ...slot.wiring.attrs,
                ...rowAria?.(slot.wiring),
                ...attrs,
              },
              detail: slot.wiring.detail
                ? {
                    ...slot.wiring.detail,
                    measure: measure(index, true, slot.key),
                  }
                : undefined,
            },
          }
        : { ...slot, attrs },
    ];
  });
  return [
    ...before.map(describePinned),
    {
      kind: "virtualPad",
      key: "pad-top",
      height: window.paddingTop,
      colSpan: columnCount,
    },
    ...visible,
    {
      kind: "virtualPad",
      key: "pad-bottom",
      height: window.paddingBottom,
      colSpan: columnCount,
    },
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
  const sizing = computed(() => {
    const fallback = mobile.value
      ? (options.value.estimateCardSize ?? 240)
      : (options.value.estimateRowSize ?? 56);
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
    return {
      estimate: (index: number): number => sizes[index] ?? fallback,
      key: (index: number): string | number => keys[index] ?? index,
    };
  });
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
      count: scrollSlots.value.length,
      estimateSize: sizing.value.estimate,
      getItemKey: sizing.value.key,
      overscan: options.value.virtualOverscan ?? 5,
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
  watch([items, enabled, () => context.table.canLoadMore.value], () => {
    if (
      !printing.value &&
      context.table.canLoadMore.value &&
      endLatch.check(
        enabled.value,
        scrollSlots.value.length,
        items.value.at(-1)?.index
      )
    )
      context.table.loadMore();
  });
  const model: ComputedRef<BodyWindowModel<TRow>> = computed(() => {
    refs.begin();
    const { estimate } = sizing.value;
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
      window = initialWindow(
        scrollSlots.value.length,
        estimate,
        initialHeight,
        options.value.virtualOverscan ?? 5
      );
    } else {
      window = keyedWindow({
        enabled: enabled.value,
        count: scrollSlots.value.length,
        virtualizer: current(),
        items: items.value,
        estimateSize: estimate,
      });
    }
    const measure = (index: number, detail: boolean, key: string) =>
      refs.ref("desktop", key, index, detail ? "detail" : "row");
    const rowCount = gridRowCount(context.source.value);
    const desktopSlots = windowBodySlots(
      body.value.desktop.bodySlots ?? [],
      window,
      body.value.desktop.columnCount,
      measure,
      desktopSections.value,
      (row) => gridRowAttributes({ enabled: false, windowed: true }, row.index)
    );
    const mobileSlots = windowBodySlots(
      body.value.mobile.bodySlots ?? [],
      window,
      1,
      (index, _detail, key) => refs.ref("mobile", key, index, "row"),
      mobileSections.value,
      (row) => cardPositionAttributes(rowCount, row.index, true)
    );
    const desktopRows = window.enabled
      ? slotRows(desktopSlots)
      : body.value.desktop.rows;
    const mobileRows = window.enabled
      ? slotRows(mobileSlots)
      : body.value.mobile.rows;
    refs.finish();
    const desktop = body.value.desktop;
    const desktopColumns = windowBodyColumns(
      {
        ...desktop,
        attrs:
          window.enabled && desktop.attrs.role !== "treegrid"
            ? { ...desktop.attrs, "aria-rowcount": rowCount }
            : desktop.attrs,
        rows: desktopRows,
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
          level.some((cell) => cell.kind === "group" && cell.cell.collapsible)
        ),
      }
    );
    return {
      logicalRows: logicalRows.value,
      projection: {
        desktop: desktopColumns,
        mobile: {
          ...body.value.mobile,
          rows: mobileRows,
          bodySlots: mobileSlots,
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
        if (enabled.value && index >= 0)
          current().scrollToIndex(index, { align: "auto" });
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

/** What {@link useVirtualizerPair} keeps in step. */
interface VirtualizerPairInput {
  readonly settings: () => {
    readonly count: number;
    readonly estimateSize: (index: number) => number;
    readonly getItemKey: (index: number) => string | number;
    readonly overscan: number;
  };
  readonly enabled: () => boolean;
  /** Scroll inside a box rather than the page. */
  readonly elementMode: () => boolean;
  readonly scrollElement: () => HTMLElement | null;
  readonly scrollMargin: () => number;
  readonly active: Readonly<Ref<boolean>>;
  readonly isDisposed: () => boolean;
  /** The virtualizer moved its window. */
  readonly onChange: () => void;
  /** Its options were brought up to date. */
  readonly afterUpdate: () => void;
  /** What else attaches while the table is live. */
  readonly connect?: () => () => void;
}

/**
 * The page and box virtualizers a window switches between, kept in step:
 * one is enabled, by whether the list scrolls inside a box.
 */
function useVirtualizerPair(input: VirtualizerPairInput): {
  readonly current: () =>
    Virtualizer<HTMLElement, Element> | Virtualizer<Window, Element>;
  readonly dispose: () => void;
} {
  const common = () => ({
    ...input.settings(),
    enabled: input.enabled(),
    onChange: input.onChange,
  });
  const elementVirtualizer = new Virtualizer<HTMLElement, Element>({
    ...common(),
    enabled: false,
    getScrollElement: input.scrollElement,
    observeElementRect,
    observeElementOffset,
    scrollToFn: elementScroll,
  });
  const pageVirtualizer = new Virtualizer<Window, Element>({
    ...common(),
    enabled: false,
    getScrollElement: () => (typeof window === "undefined" ? null : window),
    observeElementRect: observeWindowRect,
    observeElementOffset: observeWindowOffset,
    scrollToFn: windowScroll,
  });
  const current = ():
    Virtualizer<HTMLElement, Element> | Virtualizer<Window, Element> =>
    input.elementMode() ? elementVirtualizer : pageVirtualizer;
  watchEffect(
    () => {
      if (input.isDisposed()) return;
      const settings = common();
      elementVirtualizer.setOptions({
        ...elementVirtualizer.options,
        ...settings,
        enabled: input.enabled() && input.elementMode(),
      });
      pageVirtualizer.setOptions({
        ...pageVirtualizer.options,
        ...settings,
        enabled: input.enabled() && !input.elementMode(),
        scrollMargin: input.scrollMargin(),
      });
      elementVirtualizer._willUpdate();
      pageVirtualizer._willUpdate();
      input.afterUpdate();
    },
    { flush: "post" }
  );
  watch(
    input.active,
    (active, _previous, cleanup) => {
      if (!active) return;
      const stopElement = elementVirtualizer._didMount();
      const stopPage = pageVirtualizer._didMount();
      const stopConnected = input.connect?.();
      cleanup(() => {
        stopConnected?.();
        stopElement();
        stopPage();
      });
    },
    { immediate: true, flush: "sync" }
  );
  return {
    current,
    dispose: () => {
      elementVirtualizer.setOptions({
        ...elementVirtualizer.options,
        enabled: false,
      });
      pageVirtualizer.setOptions({
        ...pageVirtualizer.options,
        enabled: false,
      });
      elementVirtualizer._willUpdate();
      pageVirtualizer._willUpdate();
    },
  };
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
  const endLatch = new EndReachedLatch();
  watch([items, active], () => {
    if (
      endLatch.check(
        active.value,
        input.keys().length,
        items.value.at(-1)?.index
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
