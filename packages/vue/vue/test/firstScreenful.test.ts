/**
 * A long table while its row window is on the way: the first screenful with
 * a spacer for the rest, every row where the rows are already on screen or a
 * print is asked for, and the same rows once the window arrives.
 *
 * The window's file is held back by a gate the last test opens, so every test
 * before it runs with the window pending.
 */
import type * as CoreBinding from "@adapttable/core/binding";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
} from "vue";
import { renderToString } from "vue/server-renderer";

import type { ColumnDef } from "../src/columnDef";
import { cards } from "../src/features/cards";
import {
  cellSpan,
  extraRows,
  selection,
} from "../src/features/headlessFactories";
import type {
  FeatureMountContext,
  TableFeature,
} from "../src/features/tableFeature";
import { MobileCardsChrome } from "../src/layout/cardsChrome";
import {
  DesktopTableChrome,
  type TableChromeSlots,
} from "../src/layout/tableChrome";
import type * as Virtualize from "../src/specialized/virtualize";
import { virtualize } from "../src/specialized/virtualize";
import {
  useDataTableShell,
  type UseDataTableShellOptions,
} from "../src/useDataTableShell";

const gate = vi.hoisted(() => {
  let open: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open: () => open() };
});
vi.mock("../src/features/windowLoader", async () => {
  const actual = await vi.importActual<typeof Virtualize>(
    "../src/specialized/virtualize"
  );
  return {
    virtualize: () => gate.opened.then(() => actual.virtualize()),
  };
});
// Core holds no measured count for Vue phones. This file gives cards the
// count desktop rows have, so the card path runs.
vi.mock("@adapttable/core/binding", async (importOriginal) => {
  const actual = await importOriginal<typeof CoreBinding>();
  return {
    ...actual,
    windowByDefault: (input: CoreBinding.WindowDefaultInput) =>
      actual.windowByDefault(input, {
        ...actual.WINDOW_ROW_THRESHOLDS,
        vue: { desktop: 1000, mobile: 1000 },
      }),
  };
});

interface Row {
  readonly id: string;
}
const ROW_PX = 56;
const CARD_PX = 132;
/** More than any table of this file holds: every row is on the one page. */
const PAGE = 5000;
const rowsOf = (count: number): readonly Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: String(index) }));
const columns: readonly ColumnDef<Row>[] = [{ key: "id" }];
const slots: TableChromeSlots<Row> = {
  SortButton: ({ attrs, content }) => h("button", attrs, [content]),
  SelectionCheckbox: ({ attrs }) => h("input", attrs),
  RowActions: () => null,
};

type Shell = ReturnType<typeof useDataTableShell<Row>>;
type Extra = Partial<UseDataTableShellOptions<Row>>;

/** The table as a component, and the shell of its last setup. */
function tableComponent(read: () => readonly Row[], extra: Extra = {}) {
  const held: { shell?: Shell } = {};
  const mobile = extra.forceMobile === true;
  const component = defineComponent({
    setup() {
      const shell = useDataTableShell<Row>(() => ({
        columns,
        rowKey: (row: Row) => row.id,
        urlSync: false,
        paginationMode: "infinite",
        defaults: { limit: PAGE },
        forceMobile: false,
        ...extra,
        data: read(),
      }));
      held.shell = shell;
      return () =>
        mobile
          ? MobileCardsChrome({ model: shell.mobile.value, slots })
          : DesktopTableChrome({ model: shell.desktop.value, slots });
    },
  });
  return { component, held };
}

const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
  vi.restoreAllMocks();
});

/** Mount a table in the browser, with nothing from a server. */
function mountTable(read: () => readonly Row[], extra: Extra = {}) {
  const { component, held } = tableComponent(read, extra);
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(component);
  app.mount(root);
  cleanup.push(() => {
    app.unmount();
    root.remove();
  });
  if (!held.shell) throw new Error("the table did not set up");
  return { root, shell: held.shell };
}

const drawnIds = (root: Element): string[] =>
  [...root.querySelectorAll<HTMLElement>("[data-row-id]")].map(
    (row) => row.dataset.rowId ?? ""
  );
const spacers = (root: Element): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(
    '[data-adapttable-part="virtual-spacer"]'
  ),
];
/** The height of a spacer: a desktop spacer states it on its cell. */
const spacerHeight = (spacer: HTMLElement | undefined): number =>
  Number.parseFloat(
    (spacer?.querySelector<HTMLElement>("td") ?? spacer)?.style.height ?? ""
  );
const firstIds = (count: number): string[] =>
  Array.from({ length: count }, (_, index) => String(index));

describe("a long table while its row window is on the way", () => {
  it("draws the first screenful of rows and holds the rest open as a spacer", async () => {
    const data = rowsOf(1200);
    const { root, shell } = mountTable(() => data);
    await nextTick();
    const ids = drawnIds(root);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length).toBeLessThan(60);
    expect(ids).toEqual(firstIds(ids.length));
    const [top, bottom] = spacers(root);
    expect(spacerHeight(top)).toBe(0);
    expect(spacerHeight(bottom)).toBe((data.length - ids.length) * ROW_PX);
    // The table states how many rows it has, and every row is still there
    // for the keyboard and find.
    expect(root.querySelector("table")?.getAttribute("aria-rowcount")).toBe(
      String(data.length)
    );
    expect(shell.bodyRows.value).toHaveLength(data.length);
    expect(shell.features.value.map((feature) => feature.id)).not.toContain(
      "virtualize"
    );
  });

  it("draws the first screenful of cards the same way", async () => {
    const data = rowsOf(1200);
    const { root } = mountTable(() => data, {
      features: [cards()],
      forceMobile: true,
    });
    await nextTick();
    const ids = drawnIds(root);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length).toBeLessThan(60);
    expect(ids).toEqual(firstIds(ids.length));
    const bottom = spacers(root).at(-1);
    expect(spacerHeight(bottom)).toBe((data.length - ids.length) * CARD_PX);
  });

  it("cuts a body a feature assembles, and leaves one whose cells span rows", async () => {
    const data = rowsOf(1200);
    const assembled = mountTable(() => data, { features: [extraRows([])] });
    await nextTick();
    const ids = drawnIds(assembled.root);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length).toBeLessThan(60);
    expect(spacerHeight(spacers(assembled.root).at(-1))).toBe(
      (data.length - ids.length) * ROW_PX
    );
    // A cell that spans rows is drawn by its first row, which a cut may drop.
    const spanned = mountTable(() => data, {
      features: [
        cellSpan<Row>(({ sectionRowIndex }) =>
          sectionRowIndex === 0 ? { rowSpan: 2 } : undefined
        ),
      ],
    });
    await nextTick();
    expect(drawnIds(spanned.root)).toHaveLength(data.length);
    expect(spacers(spanned.root)).toEqual([]);
  });

  it("draws the first screenful when the rows arrive after an empty mount", async () => {
    const data = shallowRef<readonly Row[]>([]);
    const { root } = mountTable(() => data.value);
    await nextTick();
    expect(drawnIds(root)).toEqual([]);
    data.value = rowsOf(1200);
    await nextTick();
    await nextTick();
    const ids = drawnIds(root);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length).toBeLessThan(60);
    expect(spacers(root)).toHaveLength(2);
  });

  it("keeps the rows on screen when the table grows past the count", async () => {
    const data = shallowRef(rowsOf(900));
    const { root } = mountTable(() => data.value);
    await nextTick();
    expect(drawnIds(root)).toHaveLength(900);
    data.value = rowsOf(1100);
    await nextTick();
    await nextTick();
    expect(drawnIds(root)).toHaveLength(1100);
    expect(spacers(root)).toEqual([]);
  });

  it("draws every row over server HTML, as the server did", async () => {
    const data = rowsOf(1000);
    const server = tableComponent(() => data);
    const html = await renderToString(createSSRApp(server.component));
    const root = document.createElement("div");
    root.innerHTML = html;
    document.body.append(root);
    expect(drawnIds(root)).toHaveLength(data.length);
    const firstRow = root.querySelector('[data-row-id="0"]');
    const lastRow = root.querySelector('[data-row-id="999"]');
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const error = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const client = tableComponent(() => data);
    const app = createSSRApp(client.component);
    app.mount(root);
    cleanup.push(() => {
      app.unmount();
      root.remove();
    });
    await nextTick();
    await nextTick();
    const mismatches = [...warn.mock.calls, ...error.mock.calls]
      .map((call) => String(call[0]))
      .filter((message) => message.includes("Hydration"));
    expect(mismatches).toEqual([]);
    expect(drawnIds(root)).toHaveLength(data.length);
    expect(spacers(root)).toEqual([]);
    // The server's elements are the table's rows, first to last.
    expect(root.querySelector('[data-row-id="0"]')).toBe(firstRow);
    expect(root.querySelector('[data-row-id="999"]')).toBe(lastRow);
  });

  it("draws every row for a print, and keeps them after it", async () => {
    const data = rowsOf(1000);
    const { root } = mountTable(() => data);
    await nextTick();
    expect(drawnIds(root).length).toBeLessThan(60);
    window.dispatchEvent(new Event("beforeprint"));
    await nextTick();
    expect(drawnIds(root)).toHaveLength(data.length);
    expect(spacers(root)).toEqual([]);
    window.dispatchEvent(new Event("afterprint"));
    await nextTick();
    expect(drawnIds(root)).toHaveLength(data.length);
  });

  it("has every row on the page when a script's print reads it", async () => {
    const data = rowsOf(1000);
    const { root } = mountTable(() => data);
    await nextTick();
    // `window.print()` returns to its caller only after the page was read.
    window.dispatchEvent(new Event("beforeprint"));
    expect(drawnIds(root)).toHaveLength(data.length);
  });

  it("draws every row of a table that turned the window off", async () => {
    const data = rowsOf(1000);
    const { root } = mountTable(() => data, {
      features: [virtualize(false)],
    });
    await nextTick();
    await nextTick();
    expect(drawnIds(root)).toHaveLength(data.length);
    expect(spacers(root)).toEqual([]);
  });

  it("keeps the rows, the focus and the selection when the window arrives, and scrolls to a row asked for meanwhile", async () => {
    const scrollTo = vi
      .spyOn(window, "scrollTo")
      .mockImplementation(() => undefined);
    const data = rowsOf(1200);
    // A scroll goes no further than the page does; jsdom's page has no height.
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(
      data.length * ROW_PX
    );
    let scrollToRow: FeatureMountContext<Row>["scrollToRow"];
    const probe: TableFeature<Row> = {
      id: "scroll-probe",
      mount: (context) => {
        scrollToRow = context.scrollToRow;
      },
    };
    const { root, shell } = mountTable(() => data, {
      features: [selection({ defaultSelectedIds: ["3"] }), probe],
    });
    await nextTick();
    const before = drawnIds(root);
    expect(before.length).toBeLessThan(60);
    const kept = root.querySelector<HTMLElement>('[data-row-id="2"]');
    if (!kept) throw new Error("row 2 is not drawn");
    kept.tabIndex = -1;
    kept.focus();
    expect(document.activeElement).toBe(kept);
    // Row 900 is far past the first screenful: nothing can scroll to it yet.
    scrollToRow?.(900);
    await nextTick();
    expect(scrollTo).not.toHaveBeenCalled();
    expect(drawnIds(root)).toEqual(before);

    gate.open();
    await vi.waitFor(() => {
      expect(shell.features.value.map((feature) => feature.id)).toContain(
        "virtualize"
      );
    });
    await nextTick();
    await nextTick();
    // The same element, still focused: the rows were not drawn afresh.
    expect(root.querySelector('[data-row-id="2"]')).toBe(kept);
    expect(kept.isConnected).toBe(true);
    expect(document.activeElement).toBe(kept);
    expect([...(shell.selection.value?.selectedIds.value ?? [])]).toEqual([
      "3",
    ]);
    expect(spacers(root)).toHaveLength(2);
    expect(drawnIds(root).length).toBeLessThan(data.length);
    // The page is scrolled down to the row asked for, not left at the top.
    await vi.waitFor(() => {
      const tops = scrollTo.mock.calls.map((call): number => {
        const target: unknown = call[0];
        return typeof target === "object" &&
          target !== null &&
          "top" in target &&
          typeof target.top === "number"
          ? target.top
          : 0;
      });
      expect(Math.max(0, ...tops)).toBeGreaterThan(100 * ROW_PX);
    });
  });
});
