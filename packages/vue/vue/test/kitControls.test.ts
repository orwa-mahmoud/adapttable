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
  keepTableControls,
  menuListKey,
  rowReorderControls,
  useAssistantSheet,
  useFilterSurface,
  useHeaderFilterPopup,
  useShortcutsMenu,
  useTableSurface,
} from "../src/adapter";
import type { DataTableSurface } from "../src/shell/shellContract";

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

describe("the filter panel every kit draws", () => {
  function panel(parent?: HTMLElement) {
    const anchor = document.createElement("button");
    (parent ?? document.body).append(anchor);
    const open: Ref<boolean> = ref(true);
    let surface: FilterSurface | undefined;
    const element = shallowRef<HTMLElement | null>(null);
    mount(() => {
      const own = useFilterSurface(
        {
          get open() {
            return open.value;
          },
          anchor,
          label: "Filters",
          dir: "ltr",
          modal: false,
          onClose: () => {
            open.value = false;
          },
          children: null,
        },
        { panel: () => element.value, root: ".kit-drawer" }
      );
      surface = own;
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
                  onKeydown: own.keydown,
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
