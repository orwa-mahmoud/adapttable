/**
 * What the kits' menus and dialogs share when the library behind them brings
 * its own open state, focus or keys.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, shallowReactive } from "vue";

import {
  commandDialogFrame,
  commandDialogOpener,
  type ContextMenuTicket,
  focusMenuOnOpen,
  menuListKey,
  useContextMenuFrame,
  useContextMenuSession,
  useRowMoveFrame,
} from "../src/adapter";
import {
  clearPage,
  find,
  mountPart,
  OpenModel,
  Portal,
  press,
  settle,
} from "./nativeParts";

afterEach(clearPage);

type Writable<T> = { -readonly [K in keyof T]: T[K] };

describe("a library menu without keys or first focus", () => {
  function menu() {
    const list = document.createElement("ul");
    list.setAttribute("role", "menu");
    list.innerHTML = `
      <li role="menuitem" aria-disabled="true" tabindex="-1">Blocked</li>
      <li role="menuitem" tabindex="-1">Copy</li>
      <li><ul role="menu"><li role="menuitem" tabindex="-1">Nested</li></ul></li>
      <li role="menuitem" tabindex="-1">Delete</li>`;
    document.body.append(list);
    const [copy, remove] = [...list.children].filter(
      (item) =>
        item.getAttribute("role") === "menuitem" &&
        !item.hasAttribute("aria-disabled")
    ) as HTMLElement[];
    return { copy: copy!, list, remove: remove! };
  }
  const now = (run: () => void) => run();

  it("puts focus on the first entry that can run, once for each opening", () => {
    const { copy, list, remove } = menu();
    const ref = focusMenuOnOpen(now);
    // A library's component hands over its instance, not its element.
    ref({ $el: list });
    expect(document.activeElement).toBe(copy);
    // Vue calls an inline ref again on every draw.
    remove.focus();
    ref({ $el: list });
    expect(document.activeElement).toBe(remove);

    ref(null);
    remove.blur();
    ref(list);
    expect(document.activeElement).toBe(copy);
  });

  it("leaves the reader where they went, and a menu closed meanwhile alone", () => {
    const { list } = menu();
    const elsewhere = document.createElement("input");
    document.body.append(elsewhere);
    elsewhere.focus();
    focusMenuOnOpen(now)(list);
    expect(document.activeElement).toBe(elsewhere);

    elsewhere.blur();
    focusMenuOnOpen(now, () => false)(list);
    expect(document.activeElement).toBe(document.body);
  });

  it("walks its own entries, past what is blocked and what a submenu holds", () => {
    const { copy, list, remove } = menu();
    list.addEventListener("keydown", (event) => {
      menuListKey(event);
    });
    const at = (key: string) => {
      press(document.activeElement!, key);
      return document.activeElement;
    };
    copy.focus();
    expect(at("ArrowDown")).toBe(remove);
    expect(at("ArrowDown")).toBe(copy);
    expect(at("ArrowUp")).toBe(remove);
    expect(at("Home")).toBe(copy);
    expect(at("End")).toBe(remove);
  });

  it("runs an entry on Space, on Enter too where the library does not, and keeps other keys", () => {
    const { copy } = menu();
    const run = vi.fn();
    copy.addEventListener("click", run);
    copy.focus();
    const handled: boolean[] = [];
    const listen = (activates?: (key: string) => boolean) => {
      const answer = (event: Event) => {
        handled.push(menuListKey(event as KeyboardEvent, activates));
      };
      copy.addEventListener("keydown", answer, { once: true });
    };
    listen();
    expect(press(copy, " ").defaultPrevented).toBe(true);
    listen();
    expect(press(copy, "Enter").defaultPrevented).toBe(false);
    listen((key) => key === "Enter");
    press(copy, "Enter");
    listen();
    press(copy, "a");
    expect(handled).toEqual([true, false, true, false]);
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe("a right-click menu the library closes by itself", () => {
  async function session() {
    const onClose = vi.fn();
    const props = shallowReactive({ at: { x: 1, y: 1 }, onClose });
    const drawn: ContextMenuTicket[] = [];
    let own: ReturnType<typeof useContextMenuSession> | undefined;
    const page = await mountPart(() => {
      own = useContextMenuSession(props);
      return () => {
        const ticket = own?.draw();
        if (!ticket) return null;
        drawn.push(ticket);
        return h("ul", { role: "menu", "data-x": ticket.at.x });
      };
    });
    if (!own) throw new Error("The menu was not set up");
    return { ...page, drawn, onClose, own, props };
  }

  it("asks the table to close, and stays open until the table agrees", async () => {
    const { drawn, onClose, own } = await session();
    own.open.value = false;
    drawn.at(-1)!.close();
    expect(onClose).toHaveBeenCalledOnce();
    expect(own.open.value).toBe(true);
    expect(own.isLatest()).toBe(true);
  });

  it("ignores a late close from the place the menu stood before", async () => {
    const { drawn, onClose, props } = await session();
    const before = drawn.at(-1)!;
    props.at = { x: 9, y: 9 };
    await settle();
    expect(find('[role="menu"]').dataset.x).toBe("9");
    before.close();
    expect(onClose).not.toHaveBeenCalled();
    drawn.at(-1)!.close();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("closes nothing once its table is put away", async () => {
    const { drawn, onClose, own, shown } = await session();
    const last = drawn.at(-1)!;
    shown.value = false;
    await settle();
    expect(document.querySelector('[role="menu"]')).toBeNull();
    last.close();
    expect(onClose).not.toHaveBeenCalled();
    expect(own.isLatest()).toBe(false);
  });
});

describe("a right-click menu placed against a trigger", () => {
  it("stands at the pointer's anchor and closes with the table's word", async () => {
    const anchor = document.createElement("div");
    document.body.append(anchor);
    const container = document.createElement("section");
    document.body.append(container);
    const onClose = vi.fn();
    await mountPart(() =>
      useContextMenuFrame(
        {
          root: OpenModel,
          trigger: { render: () => h("i", { class: "trigger" }) },
          portal: Portal,
        },
        {
          at: { x: 1, y: 1 },
          anchorRef: { current: anchor },
          label: "Row menu",
          onClose,
          container,
          children: null,
        },
        () => h("ul", { role: "menu" }, "Copy")
      )
    );
    expect(anchor.querySelector(".trigger")).not.toBeNull();
    // A fullscreen table's menu opens inside the fullscreen element.
    expect(container.querySelector('[role="menu"]')?.textContent).toBe("Copy");
    find("button.model").click();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("draws nothing without a place to stand", async () => {
    const { host } = await mountPart(() =>
      useContextMenuFrame(
        { root: OpenModel, trigger: OpenModel, portal: Portal },
        {
          at: { x: 1, y: 1 },
          anchorRef: { current: null },
          label: "Row menu",
          onClose: vi.fn(),
          children: null,
        },
        () => "Copy"
      )
    );
    expect(host.textContent).toBe("");
  });
});

describe("a row's move menu with a question after it", () => {
  async function moveMenu() {
    const up = vi.fn();
    const down = vi.fn();
    const props = shallowReactive<
      Writable<Parameters<typeof useRowMoveFrame>[1]>
    >({
      label: "Move Ada",
      items: [
        { id: "up", label: "Up", disabled: true, onSelect: up },
        { id: "down", label: "Down", disabled: false, onSelect: down },
      ],
    });
    const question = () => ({
      title: "Move?",
      description: "",
      confirmLabel: "Yes",
      cancelLabel: "No",
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
    });
    const page = await mountPart(() => {
      const frame = useRowMoveFrame(
        { menu: OpenModel, dialog: OpenModel },
        props
      );
      return () =>
        frame.draw((draw) => ({
          menu: () => [
            h("button", { class: "grip", ref: frame.setTrigger }),
            ...draw.items.map((item) =>
              h("button", { id: item.id, onClick: () => draw.select(item) })
            ),
            h("i", { class: "menu-gone", onBlur: draw.onMenuClosed }),
          ],
          dialog: () => [
            h("button", {
              class: "yes",
              onClick: () => draw.finish("onConfirm"),
            }),
            h("i", { class: "dialog-gone", onBlur: draw.onDialogClosed }),
          ],
        }));
    });
    /** The library says a surface has closed and is about to move focus. */
    const gone = (name: string) => {
      const event = new Event("blur", { cancelable: true });
      find(`.${name}`).dispatchEvent(event);
      return event.defaultPrevented;
    };
    const states = () =>
      [...document.querySelectorAll<HTMLElement>("[data-open]")].map(
        (model) => model.dataset.open
      );
    return { ...page, down, gone, props, question, states, up };
  }

  it("opens on request, moves the row, and refuses a place it cannot go", async () => {
    const { down, gone, states, up } = await moveMenu();
    expect(states()).toEqual(["false"]);
    find("button.model").click();
    await settle();
    expect(states()).toEqual(["true"]);
    find("#up").click();
    expect(up).not.toHaveBeenCalled();
    find("#down").click();
    expect(down).toHaveBeenCalledOnce();
    // No question follows, so the focus goes back to the grip.
    expect(gone("menu-gone")).toBe(true);
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(find("button.grip"))
    );
  });

  it("asks before the move, answers once, and gives focus back to the grip", async () => {
    const { gone, props, question, states } = await moveMenu();
    const asked = question();
    props.confirmation = asked;
    await settle();
    expect(states()).toEqual(["false", "true"]);
    // The question takes the focus, not the grip behind it.
    expect(gone("menu-gone")).toBe(true);
    find("button.yes").click();
    expect(asked.onConfirm).toHaveBeenCalledOnce();

    props.confirmation = undefined;
    await settle();
    expect(states()).toEqual(["false", "false"]);
    expect(gone("dialog-gone")).toBe(true);
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(find("button.grip"))
    );
  });

  it("takes a dismissed question as a no, and never answers another one", async () => {
    const { props, question } = await moveMenu();
    const first = question();
    props.confirmation = first;
    await settle();
    document.querySelectorAll<HTMLElement>("button.model")[1]!.click();
    expect(first.onCancel).toHaveBeenCalledOnce();

    const second = question();
    props.confirmation = second;
    // Pressed before the new question is drawn.
    find("button.yes").click();
    expect(first.onConfirm).not.toHaveBeenCalled();
    expect(second.onConfirm).not.toHaveBeenCalled();
  });

  it("closes when its table is put away, and moves nothing from there", async () => {
    const { down, shown, states } = await moveMenu();
    find("button.model").click();
    await settle();
    const late = find("#down");
    shown.value = false;
    await settle();
    late.click();
    expect(down).not.toHaveBeenCalled();
    shown.value = true;
    await settle();
    expect(states()).toEqual(["false"]);
  });
});

/** A library's plain element around what it is given. */
const Block = defineComponent({
  setup:
    (_props, { slots }) =>
    () =>
      h("div", null, slots.default?.()),
});

describe("a command palette in a library's dialog", () => {
  const closing = () => new Event("close", { cancelable: true });

  it("gives focus back to what opened it", () => {
    const button = document.createElement("button");
    document.body.append(button);
    button.focus();
    const opener = commandDialogOpener({
      getOpener: () => null,
      isCurrent: () => true,
    });
    opener.capture();
    button.blur();
    const event = closing();
    opener.restore(event);
    // In place of the library, which would look for its own trigger.
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  it("leaves focus alone when the table has moved on or the opener is gone", () => {
    const button = document.createElement("button");
    document.body.append(button);
    let current = false;
    const opener = commandDialogOpener({
      getOpener: () => button,
      isCurrent: () => current,
    });
    opener.capture();
    opener.restore(closing());
    expect(document.activeElement).toBe(document.body);
    current = true;
    button.remove();
    opener.restore(closing());
    expect(document.activeElement).toBe(document.body);
  });

  it("is named, stands in the table's container and closes through the table", async () => {
    const container = document.createElement("section");
    document.body.append(container);
    const onClose = vi.fn();
    let current = true;
    await mountPart(
      () => () =>
        commandDialogFrame(
          {
            backdrop: Block,
            content: Block,
            root: OpenModel,
            portal: Portal,
            title: Block,
          },
          {
            children: "Commands",
            className: "mine",
            container,
            dir: "rtl",
            isCurrent: () => current,
            label: "Command palette",
            onClose,
            open: true,
          },
          commandDialogOpener({ getOpener: () => null, isCurrent: () => true }),
          { backdropClass: "shade", contentClass: "box", titleClass: "name" }
        )
    );
    const dialog = find('[data-adapttable-part="command-palette"]', container);
    expect(dialog.className).toBe("box mine");
    expect(dialog.dir).toBe("rtl");
    expect(find(".name", dialog).textContent).toBe("Command palette");
    expect(dialog.textContent).toContain("Commands");

    current = false;
    find("button.model").click();
    expect(onClose).not.toHaveBeenCalled();
    current = true;
    find("button.model").click();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
