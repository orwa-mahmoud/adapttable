import type { ConfirmHandler, ConfirmRequest } from "@adapttable/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  KeepAlive,
  nextTick,
  shallowRef,
  type VNodeChild,
} from "vue";

import {
  type ConfirmContext,
  mountConfirmHost,
  useOwnedConfirm,
} from "../src/actions/ownedConfirm";
import type { TableAssistantMenuProps } from "../src/adapter";
import {
  type ShortcutsList,
  useShortcutsList,
} from "../src/assistant/assistantMenus";
import { hintsIn } from "../src/controls/controlHint";
import { createKitButton } from "../src/controls/kitButton";
import { useMenuTrigger } from "../src/controls/menuTrigger";
import {
  type SelectTicket,
  useSelectSession,
} from "../src/controls/selectSession";
import { type TargetAttrs, useTargetAttrs } from "../src/controls/targetAttrs";
import { placeBesideAnchor } from "../src/layout/besideAnchor";

const cleanup: (() => void)[] = [];
afterEach(() => {
  for (const stop of cleanup.splice(0)) stop();
  document.body.replaceChildren();
});

/** Mounts a component that a table can put away and bring back. */
function mount(setup: () => () => VNodeChild) {
  const host = document.createElement("div");
  document.body.append(host);
  const shown = shallowRef(true);
  const Part = defineComponent({ setup });
  const app = createApp({
    render: () =>
      h(KeepAlive, null, { default: () => (shown.value ? h(Part) : null) }),
  });
  app.mount(host);
  let mounted = true;
  const unmount = () => {
    if (mounted) app.unmount();
    mounted = false;
  };
  cleanup.push(unmount);
  return { host, shown, unmount };
}
const settle = async () => {
  await nextTick();
  await nextTick();
};

describe("the confirmations a table owns", () => {
  const REQUEST: ConfirmRequest = {
    title: "Delete Ada?",
    message: "This cannot be undone.",
    confirmLabel: "Delete",
    cancelLabel: "Keep",
    onConfirm: vi.fn(),
  };
  function table(context: Partial<ConfirmContext> = {}) {
    let confirm: ConfirmHandler | undefined;
    const view = mount(() => {
      confirm = useOwnedConfirm(
        () => ({ active: true, ...context }),
        (request, owner, dialog) => {
          const host = mountConfirmHost(owner, dialog);
          dialog.close = host.dispose;
          host.draw(
            h("dialog", { open: true }, [
              request.title,
              h("button", { onClick: host.dispose }, request.cancelLabel),
            ])
          );
        }
      );
      return () => null;
    });
    return { ...view, ask: () => confirm?.(REQUEST) };
  }
  const dialogs = () => [...document.querySelectorAll("dialog")];

  it("open in the table that asked, and go once they are answered", () => {
    const container = document.createElement("section");
    document.body.append(container);
    const { ask } = table({ container });
    ask();
    expect(dialogs()).toHaveLength(1);
    expect(container.contains(dialogs()[0] ?? null)).toBe(true);
    expect(dialogs()[0]?.textContent).toContain("Delete Ada?");
    dialogs()[0]?.querySelector("button")?.click();
    expect(dialogs()).toHaveLength(0);
    expect(container.childElementCount).toBe(0);
  });

  it("close with their table, and leave another table's alone", async () => {
    const first = table();
    const second = table();
    first.ask();
    second.ask();
    expect(dialogs()).toHaveLength(2);
    first.shown.value = false;
    await settle();
    expect(dialogs()).toHaveLength(1);
    second.unmount();
    expect(dialogs()).toHaveLength(0);
  });

  it("do not open for a table that is put away", () => {
    table({ active: false }).ask();
    expect(dialogs()).toHaveLength(0);
  });
});

describe("a library's select", () => {
  function select() {
    const disabled = shallowRef(false);
    const told = vi.fn();
    const tickets: SelectTicket[] = [];
    const control = {
      get attrs() {
        return { disabled: disabled.value };
      },
      onOpenChange: told,
    };
    const view = mount(() => {
      const draw = useSelectSession(() => control);
      return () => {
        const ticket = draw();
        tickets.push(ticket);
        return h("div", { "data-open": ticket.open });
      };
    });
    return { ...view, disabled, told, last: () => tickets.at(-1)! };
  }

  it("opens and closes, and tells of each change once", async () => {
    const { last, told } = select();
    await settle();
    last().onOpenChange(true);
    await settle();
    expect(last().open).toBe(true);
    last().onOpenChange(true);
    last().onOpenChange(false);
    await settle();
    expect(last().open).toBe(false);
    expect(told.mock.calls).toEqual([[true], [false]]);
  });

  it("drops what was asked of an earlier list", async () => {
    const { last } = select();
    await settle();
    const early = last();
    expect(early.current()).toBe(true);
    early.onOpenChange(true);
    await settle();
    expect(early.current()).toBe(false);
    early.onOpenChange(false);
    expect(last().isOpen()).toBe(true);
  });

  it("closes when it is disabled or put away with its table", async () => {
    const { last, told, disabled, shown } = select();
    await settle();
    last().onOpenChange(true);
    disabled.value = true;
    await settle();
    expect(last().open).toBe(false);
    disabled.value = false;
    await settle();
    last().onOpenChange(true);
    shown.value = false;
    await settle();
    expect(told.mock.calls).toEqual([[true], [false], [true], [false]]);
  });
});

describe("a shortcuts menu without menu keys of its own", () => {
  function menu() {
    const items = shallowRef<TableAssistantMenuProps["items"]>([
      { id: "find", title: "Find Ada", part: "assistant-examples-item" },
      { id: "sort", title: "Sort by team", part: "assistant-examples-item" },
    ]);
    const onSelect = vi.fn();
    const opened = vi.fn();
    let list: ShortcutsList | undefined;
    const view = mount(() => {
      const session = useShortcutsList(
        {
          label: "Examples",
          part: "assistant-examples-menu",
          get items() {
            return items.value;
          },
          onSelect,
        },
        opened
      );
      list = session;
      return () => {
        const choose = session.draw();
        return choose
          ? [
              h(
                "button",
                {
                  ref: (node) =>
                    session.setTrigger(
                      node instanceof HTMLElement ? node : null
                    ),
                  onClick: session.toggle,
                },
                "Examples"
              ),
              session.open.value
                ? h(
                    "div",
                    { role: "menu", onKeydown: session.keydown },
                    items.value.map((item) =>
                      h(
                        "button",
                        { role: "menuitem", onClick: () => choose(item.id) },
                        item.title
                      )
                    )
                  )
                : null,
            ]
          : null;
      };
    });
    const trigger = () => view.host.querySelector("button")!;
    const entries = () => [
      ...view.host.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ];
    return { ...view, items, onSelect, opened, list: list!, trigger, entries };
  }

  it("opens from its button, runs what is chosen and closes", async () => {
    const { trigger, entries, onSelect, opened } = menu();
    await settle();
    trigger().click();
    await settle();
    expect(opened).toHaveBeenCalledOnce();
    entries()[1]?.click();
    await settle();
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("sort");
    expect(entries()).toHaveLength(0);
  });

  it("moves by key, and gives the focus back to its button on Escape", async () => {
    const { trigger, entries } = menu();
    await settle();
    trigger().click();
    await settle();
    const press = (key: string) =>
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })
      );
    entries()[0]?.focus();
    press("ArrowDown");
    expect(document.activeElement).toBe(entries()[1]);
    press("Escape");
    await settle();
    expect(entries()).toHaveLength(0);
    expect(document.activeElement).toBe(trigger());
  });

  it("stays open for the same shortcuts in a new list, and closes for others", async () => {
    const { trigger, items, list } = menu();
    await settle();
    trigger().click();
    await settle();
    items.value = items.value.map((item) => ({ ...item }));
    await settle();
    expect(list.open.value).toBe(true);
    items.value = [
      { id: "group", title: "Group by team", part: "assistant-examples-item" },
    ];
    await settle();
    expect(list.open.value).toBe(false);
  });
});

describe("a control drawn with a library's component", () => {
  it("gives the caller's ref the element, once, however often it is drawn", async () => {
    const Box = defineComponent({ setup: () => () => h("i") });
    const own = vi.fn();
    const label = shallowRef("one");
    let target: TargetAttrs | undefined;
    const { host, unmount } = mount(() => {
      const attrs = useTargetAttrs(() => ({ title: label.value, ref: own }));
      target = attrs;
      return () => h(Box, attrs());
    });
    await settle();
    const element = host.querySelector("i");
    expect(own.mock.calls).toEqual([[element]]);
    expect(target?.element()).toBe(element);
    label.value = "two";
    await settle();
    expect(element?.title).toBe("two");
    expect(own).toHaveBeenCalledOnce();
    unmount();
    expect(own).toHaveBeenLastCalledWith(null);
  });

  it("keeps a kit's own marks off the library's button", async () => {
    const Library = defineComponent({
      setup:
        (_props, { slots }) =>
        () =>
          h("button", slots.default?.()),
    });
    const button = createKitButton(
      "PlainButton",
      ({ attrs, nativeAttrs, type, control, content }) =>
        h(
          Library,
          { ...nativeAttrs, type, class: attrs.tone, ref: control },
          { default: content }
        )
    );
    const own = vi.fn();
    const { host } = mount(() => () => [
      button({ ref: own, tone: "primary", text: true, title: "Save" }, "Save"),
      button({ type: "submit", key: "send" }, "Send"),
    ]);
    await settle();
    const [save, send] = host.querySelectorAll("button");
    expect(save?.type).toBe("button");
    expect(save?.className).toBe("primary");
    expect(save?.title).toBe("Save");
    expect(save?.hasAttribute("tone")).toBe(false);
    expect(save?.hasAttribute("text")).toBe(false);
    expect(own).toHaveBeenCalledExactlyOnceWith(save);
    expect(send?.type).toBe("submit");
  });

  it("gives a menu's button the focus back while it is on the page", () => {
    const { setTrigger, returnToTrigger } = useMenuTrigger();
    const button = document.createElement("button");
    document.body.append(button);
    returnToTrigger();
    setTrigger(button);
    returnToTrigger();
    expect(document.activeElement).toBe(button);
    button.remove();
    returnToTrigger();
    expect(document.activeElement).toBe(document.body);
  });
});

describe("a control's hint in a kit's tooltip", () => {
  const withHint = hintsIn(({ text }, control) =>
    h("span", { "data-hint": text }, [control()])
  );
  const drawn = (hint: Parameters<typeof withHint>[0]) => {
    const { host } = mount(
      () => () => withHint(hint, (attrs) => h("button", attrs))
    );
    return {
      hint: host.querySelector("[data-hint]"),
      button: host.querySelector("button")!,
    };
  };

  it("describes the control only where it says more than its name", () => {
    const same = drawn({ text: "Save", name: "Save" });
    expect(same.hint).not.toBeNull();
    expect(same.button.hasAttribute("aria-description")).toBe(false);
    const more = drawn({ text: "Save every row", name: "Save" });
    expect(more.button.getAttribute("aria-description")).toBe("Save every row");
  });

  it("is the browser's own on a disabled control, and none without a text", () => {
    const disabled = drawn({ text: "Save", name: "Save", disabled: true });
    expect(disabled.hint).toBeNull();
    expect(disabled.button.title).toBe("Save");
    const none = drawn({ text: undefined, name: "Save" });
    expect(none.hint).toBeNull();
    expect(none.button.title).toBe("");
  });
});

describe("a surface beside its anchor", () => {
  function place(top: number, dir: "ltr" | "rtl", height = 100) {
    const panel = document.createElement("div");
    const anchor = document.createElement("button");
    document.body.append(anchor, panel);
    anchor.getBoundingClientRect = () => new DOMRect(200, top, 40, 20);
    panel.getBoundingClientRect = () => new DOMRect(0, 0, 100, height);
    const room = vi.fn();
    placeBesideAnchor(panel, anchor, dir, "start", room);
    return { panel, room };
  }

  it("opens under it, or above where there is no room below", () => {
    expect(place(100, "ltr").panel.style.top).toBe("124px");
    // The window is 768 px tall.
    const above = place(700, "ltr", 300);
    expect(above.panel.style.top).toBe("396px");
    expect(above.room).toHaveBeenCalledWith(
      expect.objectContaining({ maxHeight: 560, anchorWidth: 40 })
    );
  });

  it("is held to the edge its direction starts at", () => {
    expect(place(100, "ltr").panel.style.left).toBe("200px");
    expect(place(100, "rtl").panel.style.left).toBe("140px");
  });
});
