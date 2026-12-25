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

import type { TableAssistantMenuProps } from "../src/adapter";
import {
  type ShortcutsList,
  useShortcutsList,
} from "../src/assistant/assistantMenus";
import { useMenuTrigger } from "../src/controls/menuTrigger";
import {
  type SelectTicket,
  useSelectSession,
} from "../src/controls/selectSession";
import { type TargetAttrs, useTargetAttrs } from "../src/controls/targetAttrs";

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
