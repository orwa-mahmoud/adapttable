import { afterEach, describe, expect, it, vi } from "vitest";

import {
  focusFirstItem,
  menuElement,
  ownMenuKeys,
} from "../src/controls/menuKeyboard";

/** The list BootstrapVue Next draws for a dropdown with this id. */
function menu(
  labels: readonly string[],
  disabled: readonly string[] = [],
  id = "actions"
) {
  const host = document.createElement("ul");
  host.id = `${id}-menu`;
  host.className = "dropdown-menu";
  host.setAttribute("role", "menu");
  for (const label of labels) {
    const entry = document.createElement("li");
    entry.setAttribute("role", "presentation");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dropdown-item";
    button.setAttribute("role", "menuitem");
    button.textContent = label;
    if (disabled.includes(label)) button.disabled = true;
    entry.append(button);
    host.append(entry);
  }
  document.body.append(host);
  return host;
}
function item(host: HTMLElement, label: string): HTMLElement {
  return [...host.querySelectorAll<HTMLElement>(".dropdown-item")].find(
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
  target.dispatchEvent(event);
  return event;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("ownMenuKeys", () => {
  it("jumps with Home and End and skips disabled items", () => {
    const host = menu(["One", "Two", "Three", "Four"], ["One", "Four"]);
    const release = ownMenuKeys(host, vi.fn());
    item(host, "Two").focus();
    const end = press(item(host, "Two"), "End");
    expect(end.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(item(host, "Three"));
    press(item(host, "Three"), "Home");
    expect(document.activeElement).toBe(item(host, "Two"));
    release();
  });

  it("takes Escape before the kit's own listener and hands it to the surface", () => {
    const host = menu(["One"]);
    const escape = vi.fn();
    const kit = vi.fn();
    const release = ownMenuKeys(host, escape);
    host.addEventListener("keydown", kit);
    const event = press(item(host, "One"), "Escape");
    expect(escape).toHaveBeenCalledExactlyOnceWith(event);
    expect(event.defaultPrevented).toBe(true);
    expect(kit).not.toHaveBeenCalled();
    release();
  });

  it("wraps the arrows at either end and leaves the middle to the kit", () => {
    const host = menu(["One", "Two", "Three"], ["Three"]);
    const release = ownMenuKeys(host, vi.fn());
    item(host, "Two").focus();
    expect(press(item(host, "Two"), "ArrowDown").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(item(host, "One"));
    expect(press(item(host, "One"), "ArrowUp").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(item(host, "Two"));
    expect(press(item(host, "Two"), "ArrowUp").defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(item(host, "Two"));
    release();
  });

  it("leaves middle arrows, other keys, composition, handled events and empty menus to the kit", () => {
    const host = menu(["One", "Two", "Three"]);
    const escape = vi.fn();
    const release = ownMenuKeys(host, escape);
    item(host, "Two").focus();
    expect(press(item(host, "Two"), "ArrowDown").defaultPrevented).toBe(false);
    expect(press(item(host, "One"), "a").defaultPrevented).toBe(false);
    expect(
      press(item(host, "One"), "Escape", { isComposing: true }).defaultPrevented
    ).toBe(false);
    const handledAlready = new KeyboardEvent("keydown", {
      key: "End",
      bubbles: true,
      cancelable: true,
    });
    handledAlready.preventDefault();
    item(host, "One").dispatchEvent(handledAlready);
    expect(escape).not.toHaveBeenCalled();
    const empty = menu([], [], "empty");
    const releaseEmpty = ownMenuKeys(empty, escape);
    expect(press(empty, "End").defaultPrevented).toBe(false);
    releaseEmpty();
    release();
  });

  it("stops listening once released", () => {
    const host = menu(["One", "Two"]);
    const escape = vi.fn();
    ownMenuKeys(host, escape)();
    item(host, "Two").focus();
    expect(press(item(host, "Two"), "Home").defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(item(host, "Two"));
    press(item(host, "Two"), "Escape");
    expect(escape).not.toHaveBeenCalled();
  });
});

describe("focusing a menu as it opens", () => {
  it("finds the list a dropdown draws from its id", () => {
    const host = menu(["One"], [], "row-a");
    expect(menuElement(document, "row-a")).toBe(host);
    expect(menuElement(document, "missing")).toBeNull();
    expect(menuElement(null, "row-a")).toBeNull();
    expect(menuElement(undefined, "row-a")).toBeNull();
  });

  it("focuses the first enabled item from the page or the opening control only", () => {
    const host = menu(["One", "Two"], ["One"]);
    focusFirstItem(host);
    expect(document.activeElement).toBe(item(host, "Two"));
    const trigger = document.createElement("button");
    trigger.dataset.adapttablePart = "row-actions-trigger";
    document.body.append(trigger);
    trigger.focus();
    focusFirstItem(host);
    expect(document.activeElement).toBe(item(host, "Two"));
    const own = document.createElement("input");
    document.body.append(own);
    own.focus();
    focusFirstItem(host);
    expect(document.activeElement).toBe(own);
  });
});
