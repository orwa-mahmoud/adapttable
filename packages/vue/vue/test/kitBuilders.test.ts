/**
 * A kit of plain elements, made with the builders the kits share: what its
 * reader sees and does.
 */
import type { CellEditor } from "@adapttable/core";
import { textFilterSpecs } from "@adapttable/core/binding";
import { resolveLabels } from "@adapttable/core/locale";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  type PropType,
  shallowRef,
  type VNodeChild,
} from "vue";

import { createKitCommandPalette } from "../src/actions/kitCommandPalette";
import { type Attrs, elementRef } from "../src/attrs";
import { provideDataTableClassNames } from "../src/classNamesContext";
import { cellEditorControl } from "../src/editing/cellEditorControl";
import type { EditableCellEditorProps } from "../src/editing/editableCellChrome";
import { ExportProgressChrome } from "../src/export/exportChrome";
import { exportPanelSlots } from "../src/export/exportPanelSlots";
import {
  batchEditBarDraw,
  editableCellDraw,
  headerFilterDraw,
  rowEditActionsDraw,
  rowReorderDraw,
} from "../src/features/kitDraws";
import type { TableFeature } from "../src/features/tableFeature";
import type { FilterFieldOptions } from "../src/filters/filterFieldChrome";
import { filterFieldset } from "../src/filters/filterFieldset";
import type { FilterWidget } from "../src/filters/filterWidgets";
import {
  createKitDeclaredFilters,
  createKitFilters,
  type KitFilterParts,
} from "../src/filters/kitFilters";
import { createKitFiltersPanel } from "../src/filters/kitFiltersPanel";
import { kitTableOptions } from "../src/layout/kitTableOptions";
import { loadingPlaceholders } from "../src/layout/loadingPlaceholders";
import {
  batchEditBarSlotKey,
  editableCellSlotKey,
  headerFilterSlotKey,
  rowEditActionsSlotKey,
} from "../src/layout/modelChannels";
import {
  createKitStatusBar,
  statusElementSlots,
  statusTextSlots,
} from "../src/navigation/kitStatusBar";
import {
  rowActionAttrs,
  rowActionMenuContent,
} from "../src/rows/rowActionAttrs";
import {
  rowActionsControlKey,
  rowActionsDraw,
} from "../src/rows/rowActionsControl";
import { rowReorderControlKey } from "../src/specialized/contracts";
import { createKitSavedViewsPanel } from "../src/url/kitSavedViewsPanel";
import { savedViewsPanelSlots } from "../src/url/savedViewsPanelSlots";
import { useDataTableShell } from "../src/useDataTableShell";

interface Row {
  readonly id: string;
  readonly name: string;
}
const ROWS: readonly Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bea" },
];
const labels = resolveLabels(undefined);
const part = (name: string) => `[data-adapttable-part="${name}"]`;
const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
  document.body.replaceChildren();
});
function mount(setup: () => () => VNodeChild): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(
    defineComponent({
      setup() {
        provideDataTableClassNames(() => ({}));
        return setup();
      },
    })
  );
  app.mount(host);
  cleanup.push(() => app.unmount());
  return host;
}
const settle = async () => {
  await nextTick();
  await nextTick();
};
function find<T extends Element = HTMLElement>(
  host: ParentNode,
  selector: string
): T {
  const found = host.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
function type(field: HTMLInputElement, value: string) {
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
}
const button = (attrs: Attrs, content: VNodeChild) =>
  h("button", attrs, [content]);
const input = (attrs: Attrs, value: string, onChange: (to: string) => void) =>
  h("input", {
    ...attrs,
    value,
    onInput: (event: Event) => {
      if (event.target instanceof HTMLInputElement)
        onChange(event.target.value);
    },
  });

const TEXT: FilterWidget = {
  kinds: ["text"],
  render: defineComponent({
    props: {
      def: {
        type: Object as PropType<FilterFieldOptions<unknown>["def"]>,
        required: true,
      },
      source: {
        type: Object as PropType<FilterFieldOptions<unknown>["source"]>,
        required: true,
      },
    },
    setup: (props) => () =>
      input({ "aria-label": props.def.key }, "", (value) => {
        props.source.setExtra(props.def.key, value);
      }),
  }),
};
const Surface = defineComponent(
  (props: {
    readonly open: boolean;
    readonly modal: boolean;
    readonly children: VNodeChild;
  }) =>
    () =>
      props.open
        ? h("div", { role: "dialog", "data-modal": String(props.modal) }, [
            props.children,
          ])
        : null,
  { inheritAttrs: false, props: ["open", "modal", "children"] }
);
const PARTS: KitFilterParts = {
  Panel: createKitFiltersPanel("PlainFiltersPanel", {
    button,
    icon: (attrs) => h("i", attrs),
    count: (attrs, count) => h("b", attrs, String(count())),
    Tree: Surface,
    Surface,
  }),
  Chips: defineComponent(
    (props: { readonly chips: readonly { readonly label: string }[] }) => () =>
      h(
        "ul",
        props.chips.map((chip) => h("li", chip.label))
      ),
    { inheritAttrs: false, props: ["chips"] }
  ),
};

describe("the filters of a kit", () => {
  function table(feature: TableFeature<Row>) {
    let shown: () => readonly string[] = () => [];
    const host = mount(() => {
      const shell = useDataTableShell<Row>(() => ({
        data: ROWS,
        columns: [{ key: "name" }],
        rowKey: (row) => row.id,
        urlSync: false,
        forceMobile: false,
        features: [feature],
      }));
      shown = () => shell.desktop.value.rows.map((row) => row.key);
      return () => [
        ...shell.renderToolbarExtras(),
        ...shell.renderActiveFilterChips(),
      ];
    });
    return { host, shown: () => shown() };
  }

  it.each([
    ["the complete engine", createKitFilters(PARTS, [TEXT])],
    [
      "the types a table declares",
      createKitDeclaredFilters(PARTS, [TEXT], textFilterSpecs()),
    ],
  ])(
    "narrow the rows, count themselves and show a chip, on %s",
    async (_name, filters) => {
      const { host, shown } = table(
        filters<Row>([{ key: "name", type: "text", label: "Name" }])
      );
      await settle();
      expect(host.querySelector('[role="dialog"]')).toBeNull();
      expect(host.querySelector(part("filters-count"))).toBeNull();
      find<HTMLButtonElement>(host, "button").click();
      await settle();
      const panel = find(host, '[role="dialog"]');
      expect(panel.dataset.modal).toBe("false");
      type(find<HTMLInputElement>(panel, "input"), "Bea");
      await settle();
      expect(shown()).toEqual(["b"]);
      expect(find(host, part("filters-count")).textContent).toBe("1");
      expect(find(host, "li").textContent).toContain("Bea");
      find<HTMLButtonElement>(host, part("filters-clear")).click();
      await settle();
      expect(shown()).toEqual(["a", "b"]);
      find<HTMLButtonElement>(host, part("filters-done")).click();
      await settle();
      expect(host.querySelector('[role="dialog"]')).toBeNull();
    }
  );

  it("open in a drawer where the table asks for one", async () => {
    const { host } = table(
      createKitFilters(PARTS, [TEXT])<Row>([{ key: "name", type: "text" }], {
        mode: "drawer",
      })
    );
    await settle();
    find<HTMLButtonElement>(host, "button").click();
    await settle();
    expect(find(host, '[role="dialog"]').dataset.modal).toBe("true");
    find<HTMLButtonElement>(host, part("filters-close")).click();
    await settle();
    expect(host.querySelector('[role="dialog"]')).toBeNull();
  });

  it("name a field of several controls by its label", () => {
    const host = mount(
      () => () => filterFieldset("Team", {}, h("input", { type: "checkbox" }))
    );
    const group = find<HTMLFieldSetElement>(host, "fieldset");
    expect(find(group, "legend").textContent).toBe("Team");
    expect(group.querySelector("input")).not.toBeNull();
  });
});

describe("the saved views panel of a kit", () => {
  const Panel = createKitSavedViewsPanel((names) =>
    savedViewsPanelSlots(names, {
      surface: (attrs, children) => h("section", attrs, children()),
      button: ({ key, text, attrs, children }) =>
        h("button", { key, title: text, ...attrs }, children),
      badge: ({ part: name, label }) =>
        h("span", { "data-adapttable-part": name }, label),
      input: ({ attrs, value, onChange, ref }) =>
        input({ ...attrs, ref: elementRef(ref) }, value, onChange),
    })
  );
  function panel() {
    const told = {
      onApply: vi.fn(),
      onRename: vi.fn(),
      onMove: vi.fn(),
      onSetDefault: vi.fn(),
      onRemove: vi.fn(),
    };
    const host = mount(
      () => () =>
        h(Panel, {
          ...told,
          views: [
            { name: "Mine", search: "", isDefault: true },
            { name: "Theirs", search: "", readOnly: true },
          ],
          className: "own",
          classNames: { viewsPanel: "host-panel" },
          footer: "Kept in this browser",
        })
    );
    const [mine, theirs] = host.querySelectorAll<HTMLElement>(
      part("saved-view-row")
    );
    return { host, told, mine: mine!, theirs: theirs! };
  }

  it("applies and renames a view", async () => {
    const { host, told, mine } = panel();
    expect(find(host, "section").className).toBe("own host-panel");
    expect(find(host, part("saved-views-footer")).textContent).toBe(
      "Kept in this browser"
    );
    find<HTMLButtonElement>(
      mine,
      `button[title="${labels.applyView}"]`
    ).click();
    expect(told.onApply).toHaveBeenCalledExactlyOnceWith("Mine");
    find<HTMLButtonElement>(
      mine,
      `button[aria-label^="${labels.renameView}"]`
    ).click();
    await settle();
    const field = find<HTMLInputElement>(host, "input");
    expect(document.activeElement).toBe(field);
    type(field, "Ours");
    await settle();
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
    );
    expect(told.onRename).toHaveBeenCalledExactlyOnceWith("Mine", "Ours");
  });

  it("marks the default view, and one that is not the reader's to change", () => {
    const { mine, theirs } = panel();
    expect(mine.querySelector(part("saved-view-default"))).not.toBeNull();
    expect(mine.querySelector(part("saved-view-readonly"))).toBeNull();
    expect(theirs.querySelector(part("saved-view-readonly"))).not.toBeNull();
    const controls = theirs.querySelectorAll<HTMLButtonElement>(
      `${part("saved-view-controls")} button`
    );
    expect(controls.length).toBeGreaterThan(0);
    expect([...controls].every((control) => control.disabled)).toBe(true);
  });
});

describe("the command palette of a kit", () => {
  it("opens from its button and runs the command that is pressed", async () => {
    const Palette = createKitCommandPalette("PlainPalette", {
      useSlots: (props) => ({
        Surface: ({ children }) =>
          h("div", { role: "dialog", dir: props.dir }, [children]),
        Input: ({ inputProps: { value, onChange, ref, ...attrs } }) =>
          input({ ...attrs, ref: elementRef(ref) }, value, onChange),
        Item: ({ command, itemProps }) =>
          h("div", { ...itemProps }, command.label),
        Empty: ({ message }) => h("p", message),
      }),
      button,
    });
    const open = shallowRef(false);
    const run = vi.fn();
    const host = mount(
      () => () =>
        h(Palette, {
          labels,
          dir: "ltr",
          model: {
            open: open.value,
            button: true,
            commands: [{ key: "print", label: "Print", onSelect: run }],
            show: () => {
              open.value = true;
            },
            close: () => {
              open.value = false;
            },
          },
        })
    );
    const trigger = find<HTMLButtonElement>(host, "button");
    expect(trigger.type).toBe("button");
    expect(trigger.textContent).toBe(labels.commandPalette);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    trigger.click();
    await settle();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    find(host, '[role="option"]').click();
    await settle();
    expect(run).toHaveBeenCalledOnce();
    expect(host.querySelector('[role="dialog"]')).toBeNull();
  });
});

describe("an export's progress in a kit", () => {
  const slots = exportPanelSlots(
    {},
    {
      button,
      spinnerClass: "spinner",
      bar: ({ progress, label }) =>
        h("progress", { max: 100, value: progress, "aria-label": label }),
      link: (attrs, content) => h("a", attrs, [content()]),
    }
  );
  const quiet = {
    message: "",
    error: "",
    value: undefined,
    downloadUrl: undefined,
    onCancel: undefined,
    onRetry: undefined,
    onDismiss: undefined,
  };

  it("shows how far it is and can be cancelled", () => {
    const cancel = vi.fn();
    const host = mount(
      () => () =>
        ExportProgressChrome({
          labels,
          slots,
          progress: { ...quiet, status: "busy", value: 40, onCancel: cancel },
        })
    );
    expect(find<HTMLProgressElement>(host, "progress").value).toBe(40);
    find<HTMLButtonElement>(host, part("export-progress-cancel")).click();
    expect(cancel).toHaveBeenCalledOnce();
    expect(host.querySelector(part("export-progress-retry"))).toBeNull();
  });

  it("offers the file once it is done, and a second try once it failed", () => {
    const retry = vi.fn();
    const host = mount(() => () => [
      ExportProgressChrome({
        labels,
        slots,
        progress: { ...quiet, status: "done", downloadUrl: "/people.csv" },
      }),
      ExportProgressChrome({
        labels,
        slots,
        progress: {
          ...quiet,
          status: "failed",
          error: "The disk is full",
          onRetry: retry,
        },
      }),
    ]);
    expect(find(host, "a").getAttribute("href")).toBe("/people.csv");
    expect(find(host, '[role="alert"]').textContent).toBe("The disk is full");
    find<HTMLButtonElement>(host, part("export-progress-retry")).click();
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe("a kit's loading placeholders", () => {
  const drawn = (props: Partial<Parameters<typeof loadingPlaceholders>[0]>) =>
    mount(
      () => () =>
        loadingPlaceholders(
          { rows: 2, columns: 6, mobile: false, classNames: {}, ...props },
          {
            line: (attrs, width) =>
              h("hr", { ...attrs, style: { width: `${width}%` } }),
            card: (attrs, lines) => h("article", attrs, lines()),
          }
        )
    );

  it("stand for a table with its header, or for its rows alone", () => {
    const table = drawn({});
    expect(find(table, "table").getAttribute("aria-hidden")).toBe("true");
    expect(table.querySelectorAll("th")).toHaveLength(6);
    expect(table.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(drawn({ underHeader: true }).querySelector("thead")).toBeNull();
  });

  it("stand for cards of at most four lines on a phone", () => {
    const cards = drawn({ mobile: true }).querySelectorAll("article");
    expect(cards).toHaveLength(2);
    for (const card of cards)
      expect(card.querySelectorAll("hr")).toHaveLength(4);
  });

  it("draw no rows for a count that is no number", () => {
    const table = drawn({ rows: Number.NaN, columns: 0 });
    expect(table.querySelectorAll("tbody tr")).toHaveLength(0);
    expect(table.querySelectorAll("th")).toHaveLength(1);
  });
});

describe("a kit's status bar", () => {
  const bar = {
    enabled: true,
    shown: 2,
    page: 1,
    limit: 10,
    total: 2,
    selected: 1,
    labels,
    stats: {
      cells: 2,
      numeric: 2,
      sum: 30,
      average: 15,
      min: 10,
      max: 20,
    },
  };

  it.each([
    [
      "text",
      () =>
        statusTextSlots(
          () => ({}),
          (attrs, content) => h("span", attrs, content)
        ),
    ],
    [
      "elements",
      () =>
        statusElementSlots(
          () => ({}),
          (tag, attrs, children) => h(tag, attrs, children()),
          "plain"
        ),
    ],
  ])("says the rows and the selection's figures, in %s", (_name, useSlots) => {
    const StatusBar = createKitStatusBar("PlainStatusBar", useSlots);
    const host = mount(() => () => h(StatusBar, bar));
    const strip = find(host, part("status-bar"));
    expect(strip.querySelectorAll(part("status-item")).length).toBeGreaterThan(
      0
    );
    expect(find(strip, part("selection-stats")).textContent).toContain("30");
    expect(
      host.querySelector('[role="status"][aria-live="polite"]')
    ).not.toBeNull();
  });
});

describe("a row action's control", () => {
  const action = (icon?: string) => ({
    key: "open",
    label: "Open",
    attrs: { "data-kind": "open", onClick: vi.fn() },
    action: { key: "open", label: "Open", icon, onClick: vi.fn() },
  });

  it("runs the action, and not what a press on the row does", () => {
    const control = action();
    const row = vi.fn();
    const host = mount(
      () => () =>
        h("div", { onClick: row }, [
          button(rowActionAttrs<Row>(control, "own"), "Open"),
        ])
    );
    const drawn = find<HTMLButtonElement>(host, "button.own");
    drawn.click();
    expect(control.attrs.onClick).toHaveBeenCalledOnce();
    expect(row).not.toHaveBeenCalled();
  });

  it("shows an icon beside its label in a menu, and hides it from a screen reader", () => {
    const host = mount(() => () => [
      h("p", rowActionMenuContent<Row>(action(), "with-icon")),
      h("p", rowActionMenuContent<Row>(action("★"), "with-icon")),
    ]);
    const [plain, iconed] = host.querySelectorAll("p");
    expect(plain?.textContent).toBe("Open");
    expect(plain?.querySelector(".with-icon")).toBeNull();
    expect(iconed?.textContent).toBe("★Open");
    expect(iconed?.querySelector('[aria-hidden="true"]')?.textContent).toBe(
      "★"
    );
  });
});

describe("a cell's editor in a kit", () => {
  function editor(kind: CellEditor, draft: string) {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    const choice = { onChoiceBlur: vi.fn(), onOpenChange: vi.fn() };
    const host = mount(
      () => () =>
        cellEditorControl(
          {
            controller: {
              editor: kind,
              draft,
              selectOptions: [{ value: "a", label: "Ada" }],
            },
            label: "Name",
            attrs: { "aria-label": "Name" },
            editorRef: vi.fn(),
            onChange,
            onBlur,
            onKeyDown: vi.fn(),
          } as unknown as EditableCellEditorProps<Row>,
          "own",
          choice,
          {
            input: ({ attrs, type: kindOf, value, onChange: change }) =>
              input({ ...attrs, type: kindOf }, value, change),
            checkbox: ({ attrs, checked, onChange: change }) =>
              h("input", {
                ...attrs,
                type: "checkbox",
                checked,
                onChange: () => change(!checked),
              }),
            select: ({ attrs, options }) =>
              h(
                "select",
                attrs,
                options.map((option) => h("option", option.label))
              ),
            multiSelect: () => h("ul"),
          }
        )
    );
    return { host, onChange, onBlur, choice };
  }

  it.each([
    ["text", "text"],
    ["number", "number"],
    ["datetime", "datetime-local"],
  ] as const)("takes a %s in a field of its own kind", (kind, expected) => {
    const { host, onChange, onBlur } = editor(kind, "1");
    const field = find<HTMLInputElement>(host, "input.own");
    expect(field.type).toBe(expected);
    field.dispatchEvent(new Event("input"));
    expect(onChange).toHaveBeenCalledOnce();
    field.dispatchEvent(new FocusEvent("blur"));
    expect(onBlur).toHaveBeenCalledOnce();
  });

  it("ticks a yes or no, and leaves a choice when its popup lets it", () => {
    const yes = editor("boolean", "true");
    const box = find<HTMLInputElement>(yes.host, "input");
    expect(box.checked).toBe(true);
    box.click();
    expect(yes.onChange).toHaveBeenCalledExactlyOnceWith("false");
    const one = editor({ type: "select", options: ["a"] }, "a");
    find(one.host, "select").dispatchEvent(new FocusEvent("blur"));
    expect(one.onBlur).not.toHaveBeenCalled();
    expect(one.choice.onChoiceBlur).toHaveBeenCalledOnce();
    const several = editor({ type: "multi-select", options: ["a"] }, "a");
    expect(several.host.querySelector("ul")).not.toBeNull();
  });
});

describe("the parts of a kit's features", () => {
  it.each([
    ["an editable cell", editableCellDraw, editableCellSlotKey()],
    ["a row's Save and Cancel", rowEditActionsDraw, rowEditActionsSlotKey()],
    ["the batch bar", batchEditBarDraw, batchEditBarSlotKey()],
    ["a header's filter", headerFilterDraw, headerFilterSlotKey()],
    ["a row's grip", rowReorderDraw, rowReorderControlKey()],
    ["a row's actions", rowActionsDraw, rowActionsControlKey()],
  ] as const)("draw %s where the table asks for it", (_name, draw, slot) => {
    const Part = defineComponent(
      (props: { readonly label: string }) => () => h("em", props.label),
      { inheritAttrs: false, props: ["label"] }
    );
    const fill = draw(Part);
    expect(fill.slot.id).toBe(slot.id);
    const host = mount(() => () => fill.render({ label: "drawn" } as never));
    expect(find(host, "em").textContent).toBe("drawn");
  });
});

describe("a table component's options", () => {
  const own = (emit = vi.fn()) => ({
    footer: undefined,
    confirm: vi.fn(),
    environment: { dir: "rtl", density: "compact" } as const,
    emit,
  });
  const props = { data: ROWS, columns: [{ key: "name" }] };

  it("take the library's settings and the kit's dialog where the host names none", () => {
    const kit = own();
    expect(kitTableOptions<Row, undefined>(props, kit)).toMatchObject({
      dir: "rtl",
      density: "compact",
      confirm: kit.confirm,
    });
    const confirm = vi.fn();
    expect(
      kitTableOptions<Row, undefined>({ ...props, dir: "ltr", confirm }, kit)
    ).toMatchObject({ dir: "ltr", density: "compact", confirm });
  });

  it("tell the host's callback and its v-model of a change", () => {
    const emit = vi.fn();
    const onDensityChange = vi.fn();
    const options = kitTableOptions<Row, undefined>(
      { ...props, onDensityChange },
      own(emit)
    );
    options.onDensityChange?.("compact");
    expect(onDensityChange).toHaveBeenCalledExactlyOnceWith("compact");
    const layout = { hidden: ["name"], pinned: {}, order: [], widths: {} };
    options.onColumnLayoutChange(layout);
    expect(emit.mock.calls).toEqual([
      ["update:density", "compact"],
      ["update:columnLayout", layout],
    ]);
  });
});
