import { afterEach, describe, expect, it, vi } from "vitest";

import {
  focusFirstItem,
  focusOnOpen,
  handleMenuKey,
  menuHost,
} from "../src/controls/menuKeyboard";

function menu(labels: readonly string[], disabled: readonly string[] = []) {
  const host = document.createElement("ul");
  host.setAttribute("role", "menu");
  for (const label of labels) {
    const item = document.createElement("li");
    item.setAttribute("role", "menuitem");
    item.tabIndex = -1;
    item.textContent = label;
    if (disabled.includes(label)) item.setAttribute("aria-disabled", "true");
    host.append(item);
  }
  document.body.append(host);
  return host;
}
function item(host: HTMLElement, label: string): HTMLElement {
  return [...host.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (entry) => entry.textContent === label
  )!;
}
function press(target: Element, key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  Object.defineProperty(event, "target", { value: target });
  return { event, handled: handleMenuKey(event) };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("handleMenuKey", () => {
  it("wraps Arrow Down and Arrow Up and skips disabled items", () => {
    const host = menu(["One", "Two", "Three"], ["Two"]);
    item(host, "One").focus();
    expect(press(item(host, "One"), "ArrowDown").handled).toBe(true);
    expect(document.activeElement).toBe(item(host, "Three"));
    press(item(host, "Three"), "ArrowDown");
    expect(document.activeElement).toBe(item(host, "One"));
    press(item(host, "One"), "ArrowUp");
    expect(document.activeElement).toBe(item(host, "Three"));
  });

  it("enters the menu from its own element at either end", () => {
    const host = menu(["One", "Two", "Three"]);
    press(host, "ArrowDown");
    expect(document.activeElement).toBe(item(host, "One"));
    press(host, "ArrowUp");
    expect(document.activeElement).toBe(item(host, "Three"));
  });

  it("jumps with Home and End", () => {
    const host = menu(["One", "Two", "Three"]);
    press(item(host, "Two"), "End");
    expect(document.activeElement).toBe(item(host, "Three"));
    press(item(host, "Three"), "Home");
    expect(document.activeElement).toBe(item(host, "One"));
  });

  it("activates the focused item with Space", () => {
    const host = menu(["One", "Two"]);
    const click = vi.fn();
    item(host, "Two").addEventListener("click", click);
    const { event, handled } = press(item(host, "Two"), " ");
    expect(handled).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(click).toHaveBeenCalledOnce();
  });

  it("leaves other keys, composition, handled events and outside targets alone", () => {
    const host = menu(["One"]);
    expect(press(item(host, "One"), "a").handled).toBe(false);
    expect(press(host, " ").handled).toBe(false);
    expect(
      press(item(host, "One"), "ArrowDown", { isComposing: true }).handled
    ).toBe(false);
    const handledAlready = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      cancelable: true,
    });
    handledAlready.preventDefault();
    Object.defineProperty(handledAlready, "target", {
      value: item(host, "One"),
    });
    expect(handleMenuKey(handledAlready)).toBe(false);
    const outside = document.createElement("button");
    document.body.append(outside);
    expect(press(outside, "ArrowDown").handled).toBe(false);
    const empty = menu([]);
    expect(press(empty, "ArrowDown").handled).toBe(false);
    const notElement = new KeyboardEvent("keydown", { key: "ArrowDown" });
    Object.defineProperty(notElement, "target", { value: window });
    expect(handleMenuKey(notElement)).toBe(false);
  });

  it("ignores the items of a nested submenu", () => {
    const host = menu(["One", "Two"]);
    const first = item(host, "One");
    const second = item(host, "Two");
    const nested = menu(["Inner"]);
    first.append(nested);
    press(first, "End");
    expect(document.activeElement).toBe(second);
  });
});

describe("focusing a menu as it opens", () => {
  it("reads the host element from a component instance", () => {
    const host = document.createElement("div");
    expect(menuHost({ $el: host })).toBe(host);
    expect(menuHost({ $el: document.createTextNode("") })).toBeNull();
    expect(menuHost(null)).toBeNull();
    expect(menuHost("menu")).toBeNull();
  });

  it("focuses the first item from the page or the opening control only", () => {
    const host = menu(["One", "Two"]);
    focusFirstItem(host);
    expect(document.activeElement).toBe(item(host, "One"));
    const trigger = document.createElement("button");
    trigger.dataset.adapttablePart = "row-actions-trigger";
    document.body.append(trigger);
    trigger.focus();
    focusFirstItem(host);
    expect(document.activeElement).toBe(item(host, "One"));
    const own = document.createElement("input");
    document.body.append(own);
    own.focus();
    focusFirstItem(host);
    expect(document.activeElement).toBe(own);
  });

  it("moves focus once per new list, while it is connected and current", () => {
    const host = menu(["One"]);
    const runs: (() => void)[] = [];
    let current = true;
    const ref = focusOnOpen(
      (run) => runs.push(run),
      () => current
    );
    ref({ $el: host });
    ref({ $el: host });
    expect(runs).toHaveLength(1);
    runs[0]!();
    expect(document.activeElement).toBe(item(host, "One"));
    ref(null);
    expect(runs).toHaveLength(1);
    const next = menu(["Next"]);
    current = false;
    ref({ $el: next });
    runs[1]!();
    expect(document.activeElement).toBe(item(host, "One"));
    const detached = document.createElement("ul");
    ref({ $el: detached });
    current = true;
    runs[2]!();
    expect(document.activeElement).toBe(item(host, "One"));
  });

  it("waits for a dropdown that is still hidden", () => {
    let drawn = (): void => undefined;
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          drawn = callback;
        }
        readonly observe = (): void => undefined;
        readonly unobserve = (): void => undefined;
        readonly disconnect = disconnect;
      }
    );
    const host = menu(["One"]);
    const popup = document.createElement("div");
    popup.className = "ant-dropdown";
    popup.style.display = "none";
    host.replaceWith(popup);
    popup.append(host);
    focusOnOpen((run) => run())({ $el: host });
    expect(document.activeElement).not.toBe(item(host, "One"));
    drawn();
    expect(document.activeElement).not.toBe(item(host, "One"));
    popup.style.display = "";
    drawn();
    expect(document.activeElement).toBe(item(host, "One"));
    expect(disconnect).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it("schedules with the default current check", () => {
    const host = menu(["One"]);
    const ref = focusOnOpen((run) => run());
    ref({ $el: host });
    expect(document.activeElement).toBe(item(host, "One"));
  });
});
