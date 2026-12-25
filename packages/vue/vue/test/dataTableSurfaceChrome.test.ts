import { slotRender } from "@adapttable/core/binding";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  createCommentVNode,
  createSSRApp,
  defineComponent,
  effectScope,
  h,
  nextTick,
  onMounted,
  onUnmounted,
  shallowRef,
} from "vue";
import { renderToString } from "vue/server-renderer";

import { SIDE_PANEL_CONTROL } from "../src/actions/contracts";
import { SIDE_PANEL_MODEL } from "../src/actions/sidePanelChrome";
import { cards, createAdapterCardsFeature } from "../src/features/cards";
import { selection } from "../src/features/headlessFactories";
import { createAdapterSearchFeature } from "../src/features/search";
import { extendFeature } from "../src/features/tableFeature";
import {
  DataTableSurfaceChrome,
  type DataTableSurfaceSlots,
} from "../src/layout/dataTableSurfaceChrome";
import {
  DesktopTableChrome,
  type TableChromeSlots,
} from "../src/layout/tableChrome";
import { sidePanel } from "../src/side-panel";
import { useFrontendData } from "../src/source/useFrontendData";
import type { DataTableProps } from "../src/tableAdapterContracts";
import { useDataTableShell } from "../src/useDataTableShell";
import { noControls } from "./fixtures/plainControls";

interface Row {
  id: string;
  name: string;
}
const options: DataTableProps<Row> = {
  data: [
    { id: "a", name: "Ada" },
    { id: "b", name: "Bea" },
  ],
  columns: [{ key: "name" }],
  rowKey: (row) => row.id,
  defaults: { limit: 1 },
  paginationMode: "paged",
  urlSync: false,
};
const cleanup: (() => void)[] = [];
afterEach(() => cleanup.splice(0).forEach((run) => run()));
const search = createAdapterSearchFeature(({ attrs, label }) =>
  h("kit-search", attrs, label)
);
function paint(): DataTableSurfaceSlots<Row> {
  return {
    Select: ({ attrs, value }) => h("kit-select", attrs, value),
    Button: ({ attrs, content }) => h("kit-button", attrs, [content]),
    Loading: () => h("kit-loading"),
    Desktop: () => h("kit-desktop-body"),
    controls: noControls(),
  };
}

it.each([false, true])(
  "keeps compound select labels valid through SSR and hydration (mobile=%s)",
  async (forceMobile) => {
    const props = shallowRef<DataTableProps<Row>>({
      ...options,
      features: [cards()],
      forceMobile,
      columns: [{ key: "name", sortable: true }],
    });
    const slots: DataTableSurfaceSlots<Row> = {
      ...paint(),
      Select: ({ attrs, label, value, options: choices, onChange }) =>
        h("label", { "data-kit-select": true }, [
          h("span", label),
          h(
            "select",
            {
              ...attrs,
              value,
              onChange: (event: Event) => {
                if (event.target instanceof HTMLSelectElement)
                  onChange(event.target.value);
              },
            },
            choices.map((choice) =>
              h("option", { value: choice.value }, choice.label)
            )
          ),
        ]),
    };
    const Table = defineComponent({
      setup() {
        const model = useDataTableShell(() => props.value);
        return () =>
          h(DataTableSurfaceChrome<Row>, {
            model,
            options: props.value,
            slots,
            content: {},
            rootRef: () => undefined,
            scrollRef: () => undefined,
          });
      },
    });
    const root = document.createElement("div");
    root.innerHTML = await renderToString(createSSRApp(Table));
    document.body.append(root);
    const selects = [...root.querySelectorAll("select")];
    expect(selects).toHaveLength(forceMobile ? 2 : 1);
    expect(root.querySelector("label label")).toBeNull();
    if (forceMobile) {
      // Read and seen alike: the button says the direction a press gives.
      const direction = root.querySelector(
        '[data-adapttable-part="sort-direction"]'
      );
      expect(direction?.textContent).toBe("Sort descending");
      expect(direction?.hasAttribute("aria-label")).toBe(false);
    }
    for (const select of selects) {
      expect(select.labels).toHaveLength(1);
      expect(select.getAttribute("aria-label")).toBeTruthy();
    }
    const warn = vi.spyOn(console, "warn");
    const error = vi.spyOn(console, "error");
    const app = createSSRApp(Table);
    app.mount(root);
    cleanup.push(() => {
      app.unmount();
      root.remove();
      warn.mockRestore();
      error.mockRestore();
    });
    await nextTick();
    expect([...root.querySelectorAll("select")]).toEqual(selects);
    selects[0]?.focus();
    props.value = { ...props.value, classNames: { root: "updated" } };
    await nextTick();
    expect(document.activeElement).toBe(selects[0]);
    expect([...root.querySelectorAll("select")]).toEqual(selects);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  }
);

describe("required table surface paint", () => {
  it.each(["Select", "Button", "Loading", "Desktop"] as const)(
    "fails explicitly when %s is absent",
    (name) => {
      const scope = effectScope();
      cleanup.push(() => scope.stop());
      const model = scope.run(() => useDataTableShell(options));
      if (!model) throw new Error("Missing shell");
      const slots = paint();
      Reflect.deleteProperty(slots, name);
      expect(() =>
        DataTableSurfaceChrome(
          {
            model,
            options: { searchable: false },
            slots,
            content: {},
            rootRef: () => undefined,
            scrollRef: () => undefined,
          },
          { attrs: {} }
        )
      ).toThrow(`DataTableSurfaceChrome requires the ${name} slot`);
    }
  );

  it("keeps real refs and stateful content alive across updates and uses only supplied paint", async () => {
    const props = shallowRef<DataTableProps<Row>>({
      ...options,
      features: [search()],
      maxHeight: 360,
    });
    const rootRef = vi.fn<(element: HTMLElement | null) => void>();
    const scrollRef = vi.fn<(element: HTMLElement | null) => void>();
    const mounts = vi.fn();
    const unmounts = vi.fn();
    const Toolbar = defineComponent({
      setup() {
        onMounted(mounts);
        onUnmounted(unmounts);
        return () => h("kit-toolbar", "Keep me");
      },
    });
    const root = document.createElement("div");
    const click = vi.fn();
    const app = createApp({
      setup() {
        const model = useDataTableShell(() => props.value);
        return () =>
          h(DataTableSurfaceChrome<Row>, {
            model,
            options: props.value,
            slots: paint(),
            content: { toolbar: () => h(Toolbar) },
            rootRef,
            scrollRef,
            id: "host-root",
            class: "host-class",
            onClick: click,
          });
      },
    });
    app.mount(root);
    cleanup.push(() => {
      app.unmount();
      root.remove();
    });
    const surface = root.querySelector<HTMLElement>(
      '[data-adapttable-part="root"]'
    );
    const scroll = root.querySelector<HTMLElement>(
      '[data-adapttable-part="scroll-box"]'
    );
    expect(scroll?.style.maxHeight).toBe("360px");
    expect(scroll?.tabIndex).toBe(0);
    expect(rootRef).toHaveBeenLastCalledWith(surface);
    expect(scrollRef).toHaveBeenLastCalledWith(scroll);
    expect(surface?.id).toBe("host-root");
    expect(surface?.className).toBe("host-class");
    surface?.click();
    expect(click).toHaveBeenCalledOnce();
    expect(root.querySelector("button, input, select")).toBeNull();
    expect(root.querySelector("kit-search")).not.toBeNull();
    expect(root.querySelector("kit-desktop-body")).not.toBeNull();
    expect(root.querySelector("table, tbody, tr, td")).toBeNull();
    expect(root.querySelector("kit-select")).not.toBeNull();
    expect(root.querySelector("kit-button")).not.toBeNull();
    const toolbar = root.querySelector("kit-toolbar");
    props.value = {
      ...props.value,
      features: [
        cards(),
        search(),
        createAdapterCardsFeature(() => h("kit-mobile-body"))(),
      ],
      forceMobile: true,
      maxHeight: "60vh",
      classNames: { root: "kit-root" },
    };
    await nextTick();
    expect(root.querySelector("kit-toolbar")).toBe(toolbar);
    expect(scroll?.style.maxHeight).toBe("60vh");
    expect(root.querySelector("kit-desktop-body")).toBeNull();
    expect(root.querySelector("kit-mobile-body")).not.toBeNull();
    expect(mounts).toHaveBeenCalledOnce();
    expect(unmounts).not.toHaveBeenCalled();
    expect(surface?.className).toBe("host-class kit-root");
    cleanup.pop()?.();
    expect(rootRef).toHaveBeenLastCalledWith(null);
    expect(scrollRef).toHaveBeenLastCalledWith(null);
    expect(unmounts).toHaveBeenCalledOnce();
  });

  it("uses Vue slot fallbacks for empty content and accepts scalar or VNode content", async () => {
    const props = shallowRef<DataTableProps<Row>>({
      ...options,
      data: [],
      isLoading: true,
    });
    const custom = shallowRef(false);
    const root = document.createElement("div");
    const app = createApp({
      setup() {
        const model = useDataTableShell(() => props.value);
        return () =>
          h(DataTableSurfaceChrome<Row>, {
            model,
            options: props.value,
            slots: paint(),
            content: {
              loading: () =>
                custom.value
                  ? h("kit-custom-loading", "Loading override")
                  : createCommentVNode(),
              empty: () => (custom.value ? "Empty override" : []),
            },
            rootRef: () => undefined,
            scrollRef: () => undefined,
          });
      },
    });
    app.mount(root);
    cleanup.push(() => {
      app.unmount();
      root.remove();
    });
    expect(root.querySelector("kit-loading")).not.toBeNull();
    custom.value = true;
    await nextTick();
    expect(root.querySelector("kit-loading")).toBeNull();
    expect(root.querySelector("kit-custom-loading")).not.toBeNull();
    props.value = { ...props.value, isLoading: false };
    await nextTick();
    expect(root.querySelector("output")?.textContent).toBe("Empty override");
    custom.value = false;
    await nextTick();
    expect(root.querySelector("output")?.textContent).toBe("No data");
  });
});

const ModelSearch = defineComponent({
  inheritAttrs: false,
  props: { modelValue: { type: String, required: true } },
  emits: { "update:modelValue": (_value: string) => true },
  setup(props, { attrs, emit }) {
    return () =>
      h("input", {
        ...attrs,
        value: props.modelValue,
        onInput: (event: Event) => {
          if (event.target instanceof HTMLInputElement)
            emit("update:modelValue", event.target.value);
        },
      });
  },
});

it.each([
  ["native", true],
  ["native", false],
  ["model", true],
  ["model", false],
] as const)(
  "requests %s search exactly once (accepted=%s) and preserves its draft on unrelated renders",
  async (kind, accepted) => {
    const appearance = shallowRef("initial-search");
    let model: ReturnType<typeof useDataTableShell<Row>> | undefined;
    let request: ReturnType<typeof vi.fn<(value: string) => void>> | undefined;
    const callbacks: ((value: string) => void)[] = [];
    const root = document.createElement("div");
    document.body.append(root);
    const app = createApp({
      setup() {
        const base = useFrontendData<Row>({
          data: [
            { id: "a", name: "Ada" },
            { id: "b", name: "Bea" },
          ],
          columns: [{ key: "name" }],
          getRowId: (row) => row.id,
          getSearchText: (row) => row.name,
          defaults: { limit: 2 },
          urlSync: false,
        });
        request = vi.fn((value: string) => {
          if (accepted) base.value.setSearch(value);
        });
        const setSearch = request;
        const features = [
          createAdapterSearchFeature(({ attrs, value, onChange }) => {
            callbacks.push(onChange);
            if (kind === "native") return h("input", attrs);
            const { onInput: nativeInput, ...forwarded } = attrs;
            expect(nativeInput).toBeTypeOf("function");
            return h(ModelSearch, {
              ...forwarded,
              modelValue: value,
              "onUpdate:modelValue": onChange,
            });
          })(),
        ];
        const shell = useDataTableShell<Row>(() => ({
          ...options,
          features,
          source: { ...base.value, setSearch },
          searchDebounceMs: 0,
        }));
        model = shell;
        const controls: DataTableSurfaceSlots<Row> = {
          ...paint(),
        };
        return () =>
          h(DataTableSurfaceChrome<Row>, {
            model: shell,
            options: { classNames: { searchInput: appearance.value } },
            slots: controls,
            content: {},
            rootRef: () => undefined,
            scrollRef: () => undefined,
          });
      },
    });
    app.mount(root);
    cleanup.push(() => {
      app.unmount();
      root.remove();
    });
    const input = root.querySelector<HTMLInputElement>("input");
    if (!input || !model || !request) throw new Error("Missing search fixture");
    input.focus();
    input.value = "Ada";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await nextTick();
    expect(request).toHaveBeenCalledExactlyOnceWith("Ada");
    expect(model.source.value.search).toBe(accepted ? "Ada" : "");
    expect(model.table.rows.value.map((row) => row.name)).toEqual(
      accepted ? ["Ada"] : ["Ada", "Bea"]
    );
    expect(model.table.searchValue.value).toBe("Ada");
    expect(input.value).toBe("Ada");
    appearance.value = "updated-search";
    await nextTick();
    expect(root.querySelector("input")).toBe(input);
    expect(document.activeElement).toBe(input);
    expect(input.className).toBe("updated-search");
    expect(input.value).toBe("Ada");
    expect(request).toHaveBeenCalledOnce();
    const onChange = model.table.setSearchValue;
    expect(callbacks.every((callback) => callback === onChange)).toBe(true);
  }
);

describe("paged footer", () => {
  it("sorts a phone's cards by the column chosen, either way, and by none again", async () => {
    let model: ReturnType<typeof useDataTableShell<Row>> | undefined;
    const props: DataTableProps<Row> = {
      ...options,
      columns: [{ key: "name", header: "Name", sortable: true }],
      features: [cards()],
      forceMobile: true,
    };
    const choose: ((value: string) => void)[] = [];
    const root = document.createElement("div");
    const app = createApp({
      setup() {
        model = useDataTableShell(() => props);
        const shell = model;
        return () =>
          h(DataTableSurfaceChrome<Row>, {
            model: shell,
            options: props,
            slots: {
              ...paint(),
              Button: ({ attrs, content }) => h("button", attrs, [content]),
              Select: ({ attrs, onChange }) => {
                if (attrs["data-adapttable-part"] === "sort-select")
                  choose.push(onChange);
                return h("kit-select", attrs);
              },
            },
            content: {},
            rootRef: () => undefined,
            scrollRef: () => undefined,
          });
      },
    });
    app.mount(root);
    cleanup.push(() => app.unmount());
    const sorted = () => model?.source.value.sortLevels;
    const turn = () =>
      root.querySelector<HTMLButtonElement>(
        '[data-adapttable-part="sort-direction"]'
      );
    // Nothing is sorted, so there is no direction to turn around.
    expect(turn()?.disabled).toBe(true);
    choose.at(-1)?.("name");
    await nextTick();
    expect(sorted()).toEqual([{ key: "name", dir: "asc" }]);
    turn()?.click();
    await nextTick();
    expect(sorted()).toEqual([{ key: "name", dir: "desc" }]);
    turn()?.click();
    await nextTick();
    expect(sorted()).toEqual([{ key: "name", dir: "asc" }]);
    choose.at(-1)?.("");
    await nextTick();
    expect(sorted()).toEqual([]);
    // Sorted by several columns, the list shows no one choice to turn around.
    model?.source.value.setSortLevels([
      { key: "name", dir: "asc" },
      { key: "id", dir: "desc" },
    ]);
    await nextTick();
    expect(turn()?.disabled).toBe(true);
  });
  it("draws what a host's toolbar slot returns: text, a list or nothing", async () => {
    const shown = shallowRef(false);
    const root = document.createElement("div");
    const app = createApp({
      setup() {
        const model = useDataTableShell(() => options);
        return () =>
          h(DataTableSurfaceChrome<Row>, {
            model,
            options,
            slots: paint(),
            content: {
              toolbarStart: () => ["Start ", h("b", "bold"), 7],
              toolbar: () => (shown.value ? "Shown" : null),
              toolbarEnd: () => shown.value && "End",
            },
            rootRef: () => undefined,
            scrollRef: () => undefined,
          });
      },
    });
    app.mount(root);
    cleanup.push(() => app.unmount());
    const toolbar = root.querySelector('[data-adapttable-part="toolbar"]');
    expect(toolbar?.textContent).toContain("Start bold7");
    expect(toolbar?.textContent).not.toMatch(/Shown|End|null|false/);
    shown.value = true;
    await nextTick();
    expect(toolbar?.textContent).toMatch(/Shown.*End/);
  });
  it("moves between pages and page sizes through the kit's buttons and select", async () => {
    const data = Array.from({ length: 12 }, (_, index) => ({
      id: String(index),
      name: `Person ${index}`,
    }));
    const props: DataTableProps<Row> = {
      ...options,
      data,
      forceMobile: false,
    };
    const slots: DataTableSurfaceSlots<Row> = {
      ...paint(),
      Button: ({ attrs, content }) => h("button", attrs, [content]),
      Select: ({ attrs, value, options: choices, onChange }) =>
        h(
          "select",
          {
            ...attrs,
            value,
            onChange: (event: Event) => {
              if (event.target instanceof HTMLSelectElement)
                onChange(event.target.value);
            },
          },
          choices.map((choice) =>
            h("option", { value: choice.value }, choice.label)
          )
        ),
    };
    const Table = defineComponent({
      setup() {
        const model = useDataTableShell(() => props);
        return () =>
          h(DataTableSurfaceChrome<Row>, {
            model,
            options: props,
            slots,
            content: {},
            rootRef: () => undefined,
            scrollRef: () => undefined,
          });
      },
    });
    const root = document.createElement("div");
    document.body.append(root);
    const app = createApp(Table);
    app.mount(root);
    cleanup.push(() => {
      app.unmount();
      root.remove();
    });
    await nextTick();
    const part = (name: string) =>
      root.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);
    const current = () =>
      root.querySelector('[data-adapttable-part="page-number"][aria-current]')
        ?.textContent;
    expect(current()).toBe("1");
    expect(part("page-prev")?.hasAttribute("disabled")).toBe(true);
    expect(part("page-ellipsis")?.textContent).toBe("…");
    part("page-next")?.click();
    await nextTick();
    expect(current()).toBe("2");
    part("page-prev")?.click();
    await nextTick();
    expect(current()).toBe("1");
    const last = [
      ...root.querySelectorAll<HTMLElement>(
        '[data-adapttable-part="page-number"]'
      ),
    ].at(-1);
    last?.click();
    await nextTick();
    expect(current()).toBe("12");
    expect(part("page-next")?.hasAttribute("disabled")).toBe(true);
    const size = root.querySelector<HTMLSelectElement>(
      'select[data-adapttable-part="rows-per-page"]'
    );
    if (!size) throw new Error("Missing rows-per-page select");
    const larger = [...size.options]
      .map((option) => Number(option.value))
      .find((value) => value > 1 && value < data.length);
    if (larger === undefined) throw new Error("Missing a larger page size");
    size.value = String(larger);
    size.dispatchEvent(new Event("change"));
    await nextTick();
    expect(
      root.querySelectorAll('[data-adapttable-part="page-number"]')
    ).toHaveLength(Math.ceil(data.length / larger));
  });
});

it.each([false, true])(
  "redraws only the selected row through the surface (mobile=%s)",
  async (forceMobile) => {
    const drawn: string[] = [];
    const rows: TableChromeSlots<Row> = {
      SortButton: ({ attrs, content }) => h("button", attrs, [content]),
      SelectionCheckbox: (control) => {
        if (!control.header) drawn.push(String(control.checked));
        return h("input", { ...control.attrs, checked: control.checked });
      },
    };
    const slots: DataTableSurfaceSlots<Row> = {
      ...paint(),
      Desktop: ({ model, classNames }) =>
        DesktopTableChrome({ model, slots: rows, classNames }),
      controls: rows,
    };
    let shell: ReturnType<typeof useDataTableShell<Row>> | undefined;
    // No class names: the surface still hands the rows the same object.
    const props: DataTableProps<Row> = {
      ...options,
      defaults: { limit: 10 },
      features: [cards(), selection()],
      forceMobile,
    };
    const Table = defineComponent({
      setup() {
        shell = useDataTableShell(() => props);
        return () =>
          h(DataTableSurfaceChrome<Row>, {
            model: shell!,
            options: { ...props },
            slots,
            content: {},
            rootRef: () => undefined,
            scrollRef: () => undefined,
          });
      },
    });
    const root = document.createElement("div");
    document.body.append(root);
    const app = createApp(Table);
    app.mount(root);
    cleanup.push(() => {
      app.unmount();
      root.remove();
    });
    expect(drawn).toEqual(["false", "false"]);
    drawn.length = 0;

    shell!.selection.value!.toggle("b");
    await nextTick();

    expect(drawn).toEqual(["true"]);
  }
);

describe("the table body's own component", () => {
  function mountSurface(
    features: DataTableProps<Row>["features"],
    step = shallowRef(0)
  ) {
    const searches = vi.fn();
    const counted = createAdapterSearchFeature(({ attrs, label }) => {
      searches();
      return h("kit-search", attrs, label);
    });
    const created: string[] = [];
    const Table = defineComponent({
      setup() {
        const props: DataTableProps<Row> = {
          ...options,
          forceMobile: false,
          features: [counted(), ...(features ?? [])],
        };
        const model = useDataTableShell(() => props);
        const slots: DataTableSurfaceSlots<Row> = {
          ...paint(),
          Desktop: () => h("kit-desktop-body", `step ${String(step.value)}`),
        };
        return () =>
          h(DataTableSurfaceChrome<Row>, {
            model,
            options: props,
            slots,
            content: {},
            rootRef: () => undefined,
            scrollRef: () => undefined,
          });
      },
    });
    const root = document.createElement("div");
    document.body.append(root);
    const app = createApp(Table);
    app.mixin({
      created(this: { $options: { name?: string } }) {
        if (this.$options.name) created.push(this.$options.name);
      },
    });
    app.mount(root);
    cleanup.push(() => {
      app.unmount();
      root.remove();
    });
    return { root, searches, created, step };
  }

  it("draws only the body again when something the body reads changes", async () => {
    const { root, searches, step } = mountSurface(undefined);
    await nextTick();
    searches.mockClear();
    step.value = 1;
    await nextTick();
    expect(root.querySelector("kit-desktop-body")?.textContent).toBe("step 1");
    expect(searches).not.toHaveBeenCalled();
  });

  it("mounts the side panel's layout only for a table that has a side panel", async () => {
    const plain = mountSurface(undefined);
    await nextTick();
    expect(plain.created).not.toContain("SidePanelLayoutChrome");
    expect(plain.root.querySelector("kit-desktop-body")).not.toBeNull();

    const open = shallowRef<string | null>("notes");
    const withPanel = mountSurface([
      extendFeature(
        sidePanel({
          open,
          onOpenChange: (key) => {
            open.value = key;
          },
          panels: [{ key: "notes", label: "Notes", content: "Notes" }],
        }),
        [slotRender(SIDE_PANEL_CONTROL, () => h("kit-side-panel"))]
      ),
    ]);
    await nextTick();
    expect(withPanel.created).toContain("SidePanelLayoutChrome");
    const region = withPanel.root.querySelector(
      '[data-adapttable-part="table-region"]'
    );
    expect(region?.querySelector("kit-desktop-body")).not.toBeNull();
    expect(region?.querySelector("kit-side-panel")).not.toBeNull();

    // The table stays where it is while the panel closes and opens: the
    // same element, with focus still inside it.
    const body = withPanel.root.querySelector<HTMLElement>("kit-desktop-body");
    if (!body) throw new Error("No body");
    body.tabIndex = 0;
    body.focus();
    open.value = null;
    await nextTick();
    expect(withPanel.root.querySelector("kit-side-panel")).toBeNull();
    expect(withPanel.root.querySelector("kit-desktop-body")).toBe(body);
    expect(document.activeElement).toBe(body);
    open.value = "notes";
    await nextTick();
    expect(withPanel.root.querySelector("kit-side-panel")).not.toBeNull();
    expect(withPanel.root.querySelector("kit-desktop-body")).toBe(body);
    expect(document.activeElement).toBe(body);
  });
  it("lays the table out beside a panel whose model a host's own feature publishes", async () => {
    const host = mountSurface([
      {
        id: "host-side-panel",
        mount: (context) => {
          context.state.set(SIDE_PANEL_MODEL, {
            open: "notes",
            panels: [{ key: "notes", label: "Notes", content: "Notes" }],
            onOpenChange: () => undefined,
          });
        },
        renders: [slotRender(SIDE_PANEL_CONTROL, () => h("kit-side-panel"))],
      },
    ]);
    await nextTick();
    const region = host.root.querySelector(
      '[data-adapttable-part="table-region"]'
    );
    if (!region) throw new Error("No region around the table");
    expect(region.querySelector("kit-desktop-body")).toBeInstanceOf(Element);
    expect(region.querySelector("kit-side-panel")).toBeInstanceOf(Element);
  });
});
