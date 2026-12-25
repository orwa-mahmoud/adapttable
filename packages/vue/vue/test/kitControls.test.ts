import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  type Ref,
  ref,
  shallowRef,
  type VNodeChild,
} from "vue";

import {
  composerInput,
  type FilterSurface,
  type FilterSurfacePanel,
  keepTableControls,
  menuListKey,
  rowReorderControls,
  useAssistantSheet,
  useFilterSurface,
  useHeaderFilterPopup,
  usePopupDirection,
  usePopupLayer,
  useShortcutsMenu,
  useTableSurface,
} from "../src/adapter";
import { createFeatureState, provideFeatureState } from "../src/featureState";
import type { DataTableSurface } from "../src/shell/shellContract";
import { FULLSCREEN_MODEL } from "../src/viewControls/contracts";

const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
  document.body.replaceChildren();
});

function mount(
  setup: () => () => VNodeChild,
  parent: HTMLElement = document.body
) {
  const host = document.createElement("div");
  parent.append(host);
  const app = createApp(defineComponent({ setup }));
  app.mount(host);
  let mounted = true;
  const unmount = () => {
    if (mounted) app.unmount();
    mounted = false;
  };
  cleanup.push(unmount);
  return { host, unmount };
}

async function settle() {
  await nextTick();
  await nextTick();
}

function part<T extends Element>(host: ParentNode, selector: string): T {
  const element = host.querySelector<T>(selector);
  if (!element) throw new Error(`Nothing drawn for ${selector}`);
  return element;
}

describe("the row reorder controls every kit draws", () => {
  function grip() {
    const onKeyDown = vi.fn();
    const controls = rowReorderControls({
      button: (attrs, label) => h("button", attrs, label),
      menu: () => null,
    });
    const { host } = mount(
      () => () =>
        controls.Handle({
          label: "Move Ada",
          pressed: false,
          dragging: false,
          disabled: false,
          dragProps: {
            draggable: true,
            onDragStart: vi.fn(),
            onDragEnd: vi.fn(),
          },
          onKeyDown,
        })
    );
    return { grip: part<HTMLButtonElement>(host, "button"), onKeyDown };
  }

  it("moves by key and names the grip it was pressed on", () => {
    const { grip: button, onKeyDown } = grip();
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    expect(onKeyDown).toHaveBeenCalledWith(
      expect.objectContaining({ key: "ArrowDown", currentTarget: button })
    );
  });

  it("draws the grip as six dots a screen reader passes over", () => {
    const { grip: button } = grip();
    expect(button.getAttribute("aria-label")).toBe("Move Ada");
    expect(button.textContent).toBe("");
    const icon = part<SVGElement>(button, "svg");
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.querySelectorAll("circle")).toHaveLength(6);
  });

  it("leaves a key that an input method is composing with alone", () => {
    const { grip: button, onKeyDown } = grip();
    button.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", isComposing: true })
    );
    expect(onKeyDown).not.toHaveBeenCalled();
  });
});

describe("the assistant's composer in every kit", () => {
  it("shows the text the table holds when a change is turned down", () => {
    const onChange = vi.fn();
    const { host } = mount(
      () => () =>
        h("textarea", { onInput: composerInput({ value: "kept", onChange }) })
    );
    const field = part<HTMLTextAreaElement>(host, "textarea");
    field.value = "kept and more";
    field.dispatchEvent(new Event("input"));
    expect(onChange).toHaveBeenCalledWith("kept and more");
    expect(field.value).toBe("kept");
  });
});

describe("the controls a kit keeps between draws", () => {
  it("are replaced only when a host slot they carry changes", () => {
    const slots = { card: () => "one", cell: () => "cell" };
    const controls = keepTableControls(() => ({ ...slots, own: () => "own" }));
    const first = controls();
    expect(controls()).toBe(first);
    slots.card = () => "two";
    expect(controls()).not.toBe(first);
    expect(controls().card()).toBe("two");
  });
});

describe("a kit's table elements", () => {
  it("reach the shell while they are drawn and leave with the table", () => {
    const seen = shallowRef<DataTableSurface | null>(null);
    const { host, unmount } = mount(() => {
      const { attach, rootRef, scrollRef } = useTableSurface();
      attach({
        setSurface: (next) => {
          seen.value = next;
        },
      });
      return () =>
        h(
          "section",
          { ref: (node) => rootRef(node instanceof HTMLElement ? node : null) },
          [
            h("div", {
              ref: (node) =>
                scrollRef(node instanceof HTMLElement ? node : null),
            }),
          ]
        );
    });
    expect(seen.value?.rootElement?.()).toBe(part(host, "section"));
    expect(seen.value?.scrollElement()).toBe(part(host, "section > div"));
    unmount();
    expect(seen.value).toBeNull();
  });
});

describe("where a popup away from its field mounts", () => {
  it("is the library's own layer, or the table while it fills the screen", () => {
    const state = createFeatureState();
    let layer: ReturnType<typeof usePopupLayer> | undefined;
    const Field = defineComponent(() => {
      layer = usePopupLayer();
      return () => null;
    });
    mount(() => {
      provideFeatureState(state);
      return () => h(Field);
    });
    expect(layer?.()).toEqual({ teleported: true, appendTo: undefined });
    const table = document.createElement("section");
    state.set(FULLSCREEN_MODEL, {
      active: true,
      supported: true,
      toggle: vi.fn(),
      exit: vi.fn(),
      container: table,
    });
    expect(layer?.().appendTo).toBe(table);
  });

  it("reads in the direction its field stands in, once it is away from it", () => {
    const column = document.createElement("div");
    column.style.direction = "rtl";
    const field = document.createElement("input");
    column.append(field);
    document.body.append(column);
    const away = ref(false);
    let direction: ReturnType<typeof usePopupDirection> | undefined;
    mount(() => {
      direction = usePopupDirection(
        () => field,
        () => away.value
      );
      return () => null;
    });
    const [style, read] = direction!;
    read();
    expect(style.value).toBeUndefined();
    away.value = true;
    expect(style.value).toEqual({ direction: "rtl" });
  });
});

describe("the filter panel every kit draws", () => {
  function panel(
    parent?: HTMLElement,
    own?: Partial<FilterSurfacePanel>,
    asked?: { readonly modal?: boolean; readonly container?: HTMLElement }
  ) {
    const anchor = document.createElement("button");
    (parent ?? document.body).append(anchor);
    const open: Ref<boolean> = ref(true);
    let surface: FilterSurface | undefined;
    const element = shallowRef<HTMLElement | null>(null);
    mount(() => {
      const session = useFilterSurface(
        {
          get open() {
            return open.value;
          },
          anchor,
          label: "Filters",
          dir: "ltr",
          modal: asked?.modal ?? false,
          container: asked?.container,
          onClose: () => {
            open.value = false;
          },
          children: null,
        },
        { panel: () => element.value, root: ".kit-drawer", ...own }
      );
      surface = session;
      return () =>
        open.value
          ? h("div", { class: "kit-drawer", tabindex: -1 }, [
              h(
                "section",
                {
                  tabindex: -1,
                  ref: (node) => {
                    if (node instanceof HTMLElement) element.value = node;
                  },
                  onKeydown: session.keydown,
                },
                [h("input")]
              ),
            ])
          : null;
    }, parent);
    if (!surface) throw new Error("The panel was not set up");
    return { anchor, open, surface };
  }

  it("gives focus back to its button when it closes holding it", async () => {
    const { anchor, open } = panel();
    await settle();
    part<HTMLInputElement>(document, "input").focus();
    open.value = false;
    await settle();
    expect(document.activeElement).toBe(anchor);
  });

  it("leaves focus in a host's own drawer around the table", async () => {
    const drawer = document.createElement("div");
    drawer.className = "kit-drawer";
    const hostField = document.createElement("textarea");
    drawer.append(hostField);
    document.body.append(drawer);
    const { open } = panel(drawer);
    await settle();
    hostField.focus();
    open.value = false;
    await settle();
    expect(document.activeElement).toBe(hostField);
  });

  it("closes on an Escape pressed on the button that opened it", async () => {
    const { anchor, open } = panel();
    await settle();
    anchor.focus();
    // Safari's Escape at the end of a composition: the code alone tells.
    anchor.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        keyCode: 229,
        bubbles: true,
        cancelable: true,
      })
    );
    expect(open.value).toBe(true);
    anchor.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      })
    );
    expect(open.value).toBe(false);
  });

  const escape = (target: Element, handled = false) => {
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    if (handled) event.preventDefault();
    target.dispatchEvent(event);
  };

  it("takes the focus from its button, and leaves a field the reader chose", async () => {
    const { anchor, surface } = panel();
    await settle();
    anchor.focus();
    surface.focusPanel();
    expect(document.activeElement).toBe(part(document, "section"));
    const field = part<HTMLInputElement>(document, "input");
    field.focus();
    surface.focusPanel();
    expect(document.activeElement).toBe(field);
  });

  it("takes no focus once it is closed", async () => {
    const { anchor, open, surface } = panel();
    await settle();
    open.value = false;
    anchor.focus();
    surface.focusPanel();
    expect(document.activeElement).toBe(anchor);
  });

  it("leaves the focus alone when it is opened again at once", async () => {
    const { open } = panel();
    await settle();
    const field = part<HTMLInputElement>(document, "input");
    field.focus();
    open.value = false;
    open.value = true;
    await settle();
    expect(document.activeElement).toBe(field);
  });

  it("closes on an Escape from a closed list, and lets an open list have it", async () => {
    const { open, surface } = panel();
    await settle();
    const list = part<HTMLInputElement>(document, "input");
    // The library's own list stops the key before it reaches the panel.
    list.addEventListener("keydown", surface.captureKeydown);
    list.setAttribute("role", "combobox");
    list.setAttribute("aria-expanded", "true");
    const capture = new KeyboardEvent("keydown", { key: "Escape" });
    list.dispatchEvent(capture);
    expect(open.value).toBe(true);
    list.setAttribute("aria-expanded", "false");
    list.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(open.value).toBe(false);
  });

  it("keeps an Escape that a control inside it has used", async () => {
    const outside = vi.fn();
    document.body.addEventListener("keydown", outside);
    cleanup.push(() => document.body.removeEventListener("keydown", outside));
    const { open } = panel();
    await settle();
    escape(part(document, "input"), true);
    expect(open.value).toBe(true);
    // A dialog around the table must not close on it either.
    expect(outside).not.toHaveBeenCalled();
  });

  it("keeps Tab inside a modal panel", async () => {
    const trapTab = vi.fn((event: KeyboardEvent) => event.key === "Tab");
    const { open } = panel(undefined, { trapTab }, { modal: true });
    await settle();
    const field = part(document, "input");
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Tab", bubbles: true })
    );
    expect(trapTab).toHaveReturnedWith(true);
    expect(trapTab.mock.calls[0]?.[0].key).toBe("Tab");
    expect(open.value).toBe(true);
    escape(field);
    expect(open.value).toBe(false);
  });

  it("leaves focus and Escape to a library that manages both", async () => {
    const { anchor, open } = panel(undefined, { managed: () => true });
    await settle();
    anchor.focus();
    escape(anchor);
    expect(open.value).toBe(true);
    part<HTMLInputElement>(document, "input").focus();
    open.value = false;
    await settle();
    expect(document.activeElement).not.toBe(anchor);
  });

  it("mounts where the table says", async () => {
    const container = document.createElement("div");
    expect(panel(undefined, undefined, { container }).surface.container()).toBe(
      container
    );
    expect(panel().surface.container()).toBeUndefined();
  });
});

// Safari ends a composition before it reports the key that ended it: that key
// carries this code and says nothing else of the input method.
describe("a key Safari's input method has already taken", () => {
  const press = (key: string, target: HTMLElement, keyCode = 229) => {
    const event = new KeyboardEvent("keydown", {
      key,
      keyCode,
      bubbles: true,
      cancelable: true,
    });
    target.dispatchEvent(event);
    return event;
  };

  it("leaves a row where it is", () => {
    const onKeyDown = vi.fn();
    const { Handle } = rowReorderControls({
      button: (attrs, label) => h("button", attrs, label),
      menu: () => null,
    });
    const { host } = mount(
      () => () =>
        Handle({
          label: "Move Ada",
          pressed: false,
          dragging: false,
          disabled: false,
          dragProps: {
            draggable: true,
            onDragStart: vi.fn(),
            onDragEnd: vi.fn(),
          },
          onKeyDown,
        })
    );
    press("Enter", part(host, "button"));
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it("moves nothing in a menu", () => {
    const { host } = mount(
      () => () =>
        h("div", { role: "menu", onKeydown: menuListKey }, [
          h("button", { role: "menuitem" }, "One"),
          h("button", { role: "menuitem" }, "Two"),
        ])
    );
    const [first, second] = host.querySelectorAll("button");
    first!.focus();
    press("ArrowDown", first!);
    expect(document.activeElement).toBe(first);
    press("ArrowDown", first!, 40);
    expect(document.activeElement).toBe(second);
  });

  it("closes neither a sheet, a shortcuts menu nor a header filter", () => {
    const onClose = vi.fn();
    let menu: ReturnType<typeof useShortcutsMenu> | undefined;
    let popup: ReturnType<typeof useHeaderFilterPopup> | undefined;
    const { host } = mount(() => {
      const sheet = useAssistantSheet({ open: true, onClose });
      menu = useShortcutsMenu({
        items: [],
        label: "Shortcuts",
        onSelect: vi.fn(),
      } as unknown as Parameters<typeof useShortcutsMenu>[0]);
      popup = useHeaderFilterPopup({ def: { key: "name", type: "text" } });
      const shortcuts = menu;
      const filter = popup;
      return () => [
        h("input", { class: "sheet", onKeydown: sheet.keydown }),
        h("input", { class: "menu", onKeydown: shortcuts.keydown }),
        h("input", { class: "filter", onKeydown: filter.dismiss }),
        h("button", {
          "aria-expanded": "true",
          ref: (node) =>
            filter.setTrigger(node instanceof HTMLElement ? node : null),
        }),
      ];
    });
    // A table that is just mounted opens nothing by itself.
    menu!.open.value = true;
    popup!.open.value = true;
    for (const field of [".sheet", ".menu", ".filter"])
      press("Escape", part(host, field));
    expect(onClose).not.toHaveBeenCalled();
    expect(menu?.open.value).toBe(true);
    expect(popup?.open.value).toBe(true);
    for (const field of [".sheet", ".menu", ".filter"])
      press("Escape", part(host, field), 27);
    expect(onClose).toHaveBeenCalledOnce();
    expect(menu?.open.value).toBe(false);
    expect(popup?.open.value).toBe(false);
  });
});
