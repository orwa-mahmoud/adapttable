/**
 * The card list as a grid, and the kit slots around it.
 *
 * The shared chrome lays the cards out several to a line and keeps what is
 * not a card on a line of its own; a kit may hand it its own card, chip,
 * empty state, error state and refresh line. Each slot is optional: without
 * one, the chrome draws what it drew before.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computed,
  createApp,
  defineComponent,
  effectScope,
  h,
  nextTick,
  shallowRef,
  type VNodeChild,
} from "vue";

import type { ColumnDef } from "../src/columnDef";
import { cards } from "../src/features/cards";
import { FilterChipsChrome } from "../src/filters/filterChipsChrome";
import { type CardRegions, MobileCardsChrome } from "../src/layout/cardsChrome";
import {
  DataTableSurfaceChrome,
  type DataTableSurfaceSlots,
} from "../src/layout/dataTableSurfaceChrome";
import { tableRowView } from "../src/layout/rowView";
import { type TableChromeSlots } from "../src/layout/tableChrome";
import type { TableBodySlot, TableRowModel } from "../src/layout/tableModels";
import { useKeyedWindow, windowBodySlots } from "../src/specialized/virtualize";
import type {
  DataTableProps,
  DataTableSlots,
} from "../src/tableAdapterContracts";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  id: string;
  name: string;
  team: string;
}
const ROWS: Row[] = [
  { id: "a", name: "Ada", team: "Core" },
  { id: "b", name: "Bea", team: "Docs" },
  { id: "c", name: "Cy", team: "Core" },
];
const COLUMNS: readonly ColumnDef<Row>[] = [
  { key: "name", mobileLabel: "" },
  { key: "team", header: "Team" },
];
const CONTROLS: TableChromeSlots<Row> = {
  SortButton: (props) => h("button", props.attrs, [props.content]),
  SelectionCheckbox: (props) => h("input", props.attrs),
  RowActions: () => null,
};

const cleanup: (() => void)[] = [];
afterEach(() => {
  cleanup.splice(0).forEach((run) => run());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

type Shell = ReturnType<typeof useDataTableShell<Row>>;

/** Mount a phone table and draw it with `draw`. */
function mount(
  draw: (shell: Shell) => VNodeChild,
  options: Partial<DataTableProps<Row>> = {}
): { readonly element: HTMLElement; readonly shell: Shell } {
  const element = document.createElement("div");
  document.body.append(element);
  let shell: Shell | undefined;
  const app = createApp(
    defineComponent({
      setup() {
        const made = useDataTableShell<Row>(() => ({
          data: ROWS,
          columns: COLUMNS,
          rowKey: (row) => row.id,
          urlSync: false,
          features: [cards()],
          forceMobile: true,
          ...options,
        }));
        shell = made;
        return () => draw(made);
      },
    })
  );
  app.mount(element);
  cleanup.push(() => {
    app.unmount();
    element.remove();
  });
  if (!shell) throw new Error("The table did not mount");
  return { element, shell };
}

/** Whether an element spans every column of the grid it sits in. */
function takesWholeLine(element: Element | null | undefined): boolean {
  if (!(element instanceof HTMLElement)) return false;
  const { gridColumn, gridColumnStart, gridColumnEnd } = element.style;
  return (
    gridColumn.replaceAll(" ", "") === "1/-1" ||
    (gridColumnStart === "1" && gridColumnEnd === "-1")
  );
}

const list = (element: HTMLElement): HTMLElement => {
  const found = element.querySelector<HTMLElement>(
    '[data-adapttable-part="cards"]'
  );
  if (!found) throw new Error("No card list");
  return found;
};

describe("the card list's grid", () => {
  it("fits as many equal cards on a line as the list is wide", () => {
    const { element } = mount((shell) =>
      MobileCardsChrome({ model: shell.mobile.value, slots: CONTROLS })
    );
    expect(list(element).style.display).toBe("grid");
    expect(list(element).style.gridTemplateColumns).toContain("auto-fill");
    expect(element.querySelectorAll("article")).toHaveLength(3);
  });

  it("leaves a list with the host's own class to the host", () => {
    const { element } = mount((shell) =>
      MobileCardsChrome({
        model: shell.mobile.value,
        slots: CONTROLS,
        classNames: { cards: "my-cards" },
      })
    );
    expect(list(element).className).toBe("my-cards");
    expect(list(element).style.display).toBe("");
  });

  it("draws a tree one card to a line", () => {
    const { element } = mount((shell) =>
      MobileCardsChrome({
        model: { ...shell.mobile.value, oneCardPerLine: true },
        slots: CONTROLS,
      })
    );
    expect(list(element).style.display).toBe("grid");
    expect(list(element).style.gridTemplateColumns).not.toContain("auto-fill");
  });

  it("keeps a spacer and an extra row on a line of their own, and places a card that begins one", () => {
    const { element } = mount((shell) => {
      const [first, second] = shell.mobile.value.rows;
      if (!first || !second) return null;
      const bodySlots: TableBodySlot<Row>[] = [
        { kind: "virtualPad", key: "pad-top", height: 120, colSpan: 1 },
        { kind: "row", key: first.key, wiring: first },
        { kind: "extra", key: "note", extraKind: "separator", colSpan: 1 },
        {
          kind: "row",
          key: second.key,
          wiring: second,
          attrs: { style: { gridColumnStart: "1" } },
        },
      ];
      return MobileCardsChrome({
        model: { ...shell.mobile.value, bodySlots },
        slots: CONTROLS,
      });
    });
    const spacer = element.querySelector<HTMLElement>(
      '[data-adapttable-part="virtual-spacer"]'
    );
    expect(spacer?.style.height).toBe("120px");
    expect(takesWholeLine(spacer)).toBe(true);
    expect(
      takesWholeLine(
        element.querySelector('[data-adapttable-part="separator-row"]')
      )
    ).toBe(true);
    const [first, second] = element.querySelectorAll<HTMLElement>("article");
    expect(takesWholeLine(first)).toBe(false);
    expect(first?.style.gridColumnStart).toBe("");
    expect(second?.style.gridColumnStart).toBe("1");
  });

  it("redraws a card whose place in the list changes while its row does not", async () => {
    const row = { key: "a" } as TableRowModel<Row>;
    const context = { model: {}, controls: {}, classNames: {} };
    const place = shallowRef<{ style: { gridColumnStart: string } }>();
    const element = document.createElement("div");
    const app = createApp({
      render: () =>
        tableRowView(row, { ...context, place: place.value }, () =>
          h("li", place.value)
        ),
    });
    app.mount(element);
    cleanup.push(() => app.unmount());
    const card = element.querySelector("li");
    expect(card?.style.gridColumnStart).toBe("");
    place.value = { style: { gridColumnStart: "1" } };
    await nextTick();
    expect(element.querySelector("li")).toBe(card);
    expect(card?.style.gridColumnStart).toBe("1");
  });

  it("gives an open card a whole line", () => {
    const { element } = mount((shell) => {
      const [first, second] = shell.mobile.value.rows;
      if (!first || !second) return null;
      const open = {
        ...first,
        detail: { expanded: true, toggleAttrs: {}, render: () => "Details" },
      };
      return MobileCardsChrome({
        model: { ...shell.mobile.value, rows: [open, second] },
        slots: {
          ...CONTROLS,
          RowDetailToggle: (props) => h("button", props.attrs),
        },
      });
    });
    const [first, second] = element.querySelectorAll<HTMLElement>("article");
    expect(takesWholeLine(first)).toBe(true);
    expect(takesWholeLine(second)).toBe(false);
  });
});

describe("a card without a kit's own", () => {
  const toggle: TableChromeSlots<Row> = {
    ...CONTROLS,
    RowDetailToggle: (props) =>
      h("button", { ...props.attrs, "data-testid": "toggle" }),
  };

  it("opens with the title and the detail toggle, above the other fields", () => {
    const { element } = mount((shell) => {
      const [first] = shell.mobile.value.rows;
      if (!first) return null;
      const open = {
        ...first,
        detail: { expanded: true, toggleAttrs: {}, render: () => "Details" },
      };
      return MobileCardsChrome({
        model: { ...shell.mobile.value, rows: [open] },
        slots: toggle,
      });
    });
    const card = element.querySelector("article");
    const [header, fields] = card?.children ?? [];
    expect(header?.textContent).toBe("Ada");
    expect(header?.querySelector('[data-testid="toggle"]')).not.toBeNull();
    expect(fields?.textContent).toBe("TeamCore");
    expect(fields?.querySelector('[data-testid="toggle"]')).toBeNull();
    expect(card?.lastElementChild?.textContent).toBe("Details");
  });

  it("puts reordering and the row's actions on one line below a rule", () => {
    const { element } = mount((shell) => {
      const [first] = shell.mobile.value.rows;
      if (!first) return null;
      const movable = {
        ...first,
        reorder: () => h("button", "Move up"),
        editActions: () => h("button", "Edit"),
      };
      return MobileCardsChrome({
        model: { ...shell.mobile.value, rows: [movable] },
        slots: toggle,
      });
    });
    const controls = element.querySelector("article > hr")?.nextElementSibling;
    expect(controls?.textContent).toBe("Move upEdit");
    expect(
      controls?.querySelector('[data-adapttable-part="card-actions"]')
        ?.textContent
    ).toBe("Edit");
  });

  it("draws no rule on a card without controls", () => {
    const { element } = mount((shell) =>
      MobileCardsChrome({ model: shell.mobile.value, slots: toggle })
    );
    expect(element.querySelectorAll("article")).toHaveLength(3);
    expect(element.querySelector("hr")).toBeNull();
  });
});

describe("a kit's own card", () => {
  const withCard: TableChromeSlots<Row> = {
    ...CONTROLS,
    RowDetailToggle: (props) =>
      h("button", { ...props.attrs, "data-testid": "toggle" }),
  };
  const kitCard = <TRow>(regions: CardRegions<TRow>) =>
    h("section", regions.attrs, [
      h("header", [regions.select, regions.title, regions.expand]),
      h("main", [regions.fields]),
      h("footer", [regions.reorder, regions.actions]),
      regions.detail,
    ]);

  it("places the regions itself: a title line, the other fields, the controls", () => {
    const { element } = mount((shell) =>
      MobileCardsChrome({
        model: shell.mobile.value,
        slots: withCard,
        card: kitCard,
      })
    );
    expect(element.querySelectorAll("article")).toHaveLength(0);
    const cards = element.querySelectorAll("section");
    expect(cards).toHaveLength(3);
    const card = cards[0];
    expect(card?.getAttribute("role")).toBe("listitem");
    // The unlabelled column is the title, in a field's own parts.
    const title = card?.querySelector("header");
    expect(title?.textContent).toBe("Ada");
    expect(
      title?.querySelector(
        '[data-adapttable-part="card-row"] [data-adapttable-part="card-value"]'
      )
    ).not.toBeNull();
    // The labelled field stays with the fields, and the title is not repeated.
    const fields = card?.querySelector("main");
    expect(
      fields?.querySelectorAll('[data-adapttable-part="card-row"]')
    ).toHaveLength(1);
    expect(fields?.textContent).toContain("Core");
    expect(fields?.textContent).not.toContain("Ada");
  });

  it("moves the detail toggle out of the first field into a region of its own", () => {
    const { element } = mount((shell) => {
      const [first] = shell.mobile.value.rows;
      if (!first) return null;
      const open = {
        ...first,
        detail: { expanded: true, toggleAttrs: {}, render: () => "Details" },
      };
      return MobileCardsChrome({
        model: { ...shell.mobile.value, rows: [open] },
        slots: withCard,
        card: kitCard,
      });
    });
    const card = element.querySelector("section");
    expect(card?.querySelector('header [data-testid="toggle"]')).not.toBeNull();
    expect(card?.querySelector('main [data-testid="toggle"]')).toBeNull();
    expect(
      card?.querySelector('[data-adapttable-part="card-detail"]')?.textContent
    ).toBe("Details");
    expect(takesWholeLine(card)).toBe(true);
  });

  it("gives a card the host draws itself no title", () => {
    const { element } = mount((shell) =>
      MobileCardsChrome({
        model: shell.mobile.value,
        slots: {
          ...withCard,
          card: ({ row }) => h("p", `own card of ${row.name}`),
        },
        card: kitCard,
      })
    );
    const card = element.querySelector("section");
    expect(card?.querySelector("header")?.textContent).toBe("");
    expect(card?.querySelector("main")?.textContent).toBe("own card of Ada");
  });
});

describe("a card list windowed by lines", () => {
  it("measures a line by its first card and leaves out a spacer of no height", () => {
    const { shell } = mount(() => null);
    const slots: TableBodySlot<Row>[] = shell.mobile.value.rows.map((row) => ({
      kind: "row",
      key: row.key,
      wiring: row,
    }));
    const ref = vi.fn();
    // Two cards to a line: the first and the third begin one.
    const result = windowBodySlots(
      slots,
      { enabled: true, indices: [0, 1, 2], paddingTop: 0, paddingBottom: 300 },
      1,
      (index) => (index % 2 === 0 ? ref : undefined),
      undefined,
      undefined,
      undefined,
      undefined,
      (index) => (index % 2 === 0 ? index / 2 : undefined)
    );
    expect(result.map((slot) => slot.key)).toEqual([
      "a",
      "b",
      "c",
      "pad-bottom",
    ]);
    const attrs = result.map((slot) =>
      slot.kind === "row" ? slot.wiring.attrs : {}
    );
    expect(attrs[0]).toMatchObject({
      "data-index": 0,
      "data-card-line": 0,
      ref,
    });
    expect(attrs[1]?.["data-index"]).toBe(1);
    expect(attrs[1]?.ref).toBeUndefined();
    expect(attrs[1]?.["data-card-line"]).toBeUndefined();
    expect(attrs[2]).toMatchObject({ "data-index": 2, "data-card-line": 1 });
  });

  it("keeps both spacers of a list that is not counted in lines", () => {
    const { shell } = mount(() => null);
    const slots: TableBodySlot<Row>[] = shell.mobile.value.rows.map((row) => ({
      kind: "row",
      key: row.key,
      wiring: row,
    }));
    const result = windowBodySlots(
      slots,
      { enabled: true, indices: [0], paddingTop: 0, paddingBottom: 0 },
      1,
      () => vi.fn()
    );
    expect(result.map((slot) => slot.key)).toEqual([
      "pad-top",
      "a",
      "pad-bottom",
    ]);
  });
});

describe("the end of a list drawn in lines", () => {
  it("is reached again when a page only fills the last line", async () => {
    // Every line is in view, so the last one always is.
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(900);
    const box = document.createElement("div");
    document.body.append(box);
    cleanup.push(() => box.remove());
    const rows = shallowRef(5);
    const onEndReached = vi.fn();
    const scope = effectScope();
    cleanup.push(() => scope.stop());
    scope.run(() =>
      useKeyedWindow({
        // Five rows at three to a line are two lines, and so are six.
        keys: () => ["3:a", "3:d"],
        estimateSize: () => 132,
        overscan: () => undefined,
        elementMode: () => true,
        scrollElement: () => box,
        scrollMargin: () => 0,
        active: () => true,
        onEndReached,
        itemCount: () => rows.value,
        lastItemOf: (line) => Math.min((line + 1) * 3, rows.value) - 1,
      })
    );
    await nextTick();
    await nextTick();
    expect(onEndReached).toHaveBeenCalledTimes(1);
    rows.value = 6;
    await nextTick();
    expect(onEndReached).toHaveBeenCalledTimes(2);
  });
});

describe("a kit's own chip", () => {
  const chips = [{ key: "team", label: "Team: Core", onRemove: vi.fn() }];
  const labels = {
    filters: "Filters",
    clearAll: "Clear all",
    removeFilter: (label: string) => `Remove ${label}`,
  };
  const controls = {
    Remove: vi.fn(() => h("button", "x")),
    Clear: vi.fn(() => h("button", "Clear all")),
  };

  function draw(
    chip?: Parameters<typeof FilterChipsChrome>[0]["slots"]["Chip"]
  ) {
    const element = document.createElement("div");
    const app = createApp({
      render: () =>
        FilterChipsChrome({
          chips,
          labels,
          onClearAll: vi.fn(),
          slots: { ...controls, Chip: chip },
        } as unknown as Parameters<typeof FilterChipsChrome>[0]),
    });
    app.mount(element);
    cleanup.push(() => app.unmount());
    return element;
  }

  it("is drawn inside the list item, with the remove control's own attributes", () => {
    controls.Remove.mockClear();
    const element = draw(({ label, remove }) =>
      h("kit-chip", { "data-remove-label": remove.label }, [
        label,
        h("button", remove.attrs),
      ])
    );
    const item = element.querySelector('li[data-adapttable-part="chip"]');
    const chip = item?.querySelector("kit-chip");
    expect(chip?.textContent).toBe("Team: Core");
    expect(chip?.getAttribute("data-remove-label")).toBe("Remove Team: Core");
    expect(
      chip?.querySelector('[data-adapttable-part="chip-remove"]')
    ).not.toBeNull();
    expect(controls.Remove).not.toHaveBeenCalled();
  });

  it("is the label beside the remove control without one", () => {
    controls.Remove.mockClear();
    const element = draw();
    const item = element.querySelector('li[data-adapttable-part="chip"]');
    expect(item?.textContent).toBe("Team: Corex");
    expect(controls.Remove).toHaveBeenCalledTimes(1);
  });
});

describe("a kit's own empty state, error state and refresh line", () => {
  function paint(): DataTableSurfaceSlots<Row> {
    return {
      Search: ({ attrs, label }) => h("kit-search", attrs, label),
      Select: ({ attrs, value }) => h("kit-select", attrs, value),
      Button: ({ attrs, content }) => h("kit-button", attrs, [content]),
      Loading: () => h("kit-loading"),
      Desktop: () => h("kit-desktop-body"),
      controls: CONTROLS,
    };
  }

  function surface(
    slots: Partial<DataTableSurfaceSlots<Row>>,
    options: Partial<DataTableProps<Row>> = {},
    state: { readonly failed?: boolean; readonly refreshing?: boolean } = {},
    content: DataTableSlots<Row> = {}
  ): HTMLElement {
    const retry = vi.fn();
    return mount(
      (shell) =>
        h(DataTableSurfaceChrome<Row>, {
          model: {
            ...shell,
            table: {
              ...shell.table,
              errorState: computed(() =>
                state.failed
                  ? { error: new Error("offline"), retry, retrying: false }
                  : undefined
              ),
              isRefreshing: computed(() => state.refreshing === true),
            },
          },
          options: {},
          slots: { ...paint(), ...slots },
          content,
          rootRef: () => undefined,
          scrollRef: () => undefined,
        }),
      options
    ).element;
  }

  it("draws the kit's empty state as the element that carries the part", () => {
    const element = surface(
      {
        Empty: ({ attrs, message, clear }) =>
          h("kit-empty", attrs, [message, clear ? clear.label : null]),
      },
      { data: [] }
    );
    const empty = element.querySelector('[data-adapttable-part="empty"]');
    expect(empty?.tagName).toBe("KIT-EMPTY");
    expect(empty?.getAttribute("role")).toBe("status");
    expect(empty?.textContent).toBe("No data");
    expect(element.querySelector("output")).toBeNull();
  });

  it("keeps the plain empty state without the slot, and the host's own over the kit's", () => {
    expect(
      surface({}, { data: [] }).querySelector(
        'output[data-adapttable-part="empty"]'
      )?.textContent
    ).toBe("No data");
    const hosted = surface(
      { Empty: () => h("kit-empty") },
      { data: [] },
      {},
      { empty: () => "Nothing here" }
    );
    expect(hosted.querySelector("kit-empty")).toBeNull();
    expect(hosted.querySelector("output")?.textContent).toBe("Nothing here");
  });

  it("draws the kit's error state with its retry, and no alert around it", () => {
    const element = surface(
      {
        Error: ({ attrs, title, message, retry }) =>
          h("kit-alert", attrs, [
            h("b", title),
            h("p", message),
            retry ? h("button", retry.attrs, retry.label) : null,
          ]),
      },
      {},
      { failed: true }
    );
    const alerts = element.querySelectorAll('[role="alert"]');
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.tagName).toBe("KIT-ALERT");
    expect(alerts[0]?.getAttribute("data-adapttable-part")).toBe("error");
    expect(
      alerts[0]?.querySelector('[data-adapttable-part="retry-button"]')
        ?.textContent
    ).toBe("Retry");
  });

  it("keeps the plain error state without the slot", () => {
    const element = surface({}, {}, { failed: true });
    const alert = element.querySelector('div[data-adapttable-part="error"]');
    expect(alert?.querySelector("strong")).not.toBeNull();
    expect(
      alert?.querySelector('[data-adapttable-part="retry-button"]')
    ).not.toBeNull();
  });

  it("draws the kit's refresh line, or the plain label", () => {
    const kit = surface(
      { Refreshing: ({ attrs, label }) => h("kit-progress", attrs, label) },
      {},
      { refreshing: true }
    );
    const line = kit.querySelector(
      '[data-adapttable-part="refresh-indicator"]'
    );
    expect(line?.tagName).toBe("KIT-PROGRESS");
    expect(line?.getAttribute("role")).toBe("status");
    const plain = surface({}, {}, { refreshing: true });
    expect(
      plain.querySelector('div[data-adapttable-part="refresh-indicator"]')
        ?.textContent
    ).toBe("Loading…");
  });
});
