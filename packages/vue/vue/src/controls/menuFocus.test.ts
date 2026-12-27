import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { focusWasTaken, returnMenuFocus } from "./menuFocus";

describe("the focus as a menu closes", () => {
  const button = (label: string) => {
    const element = document.createElement("button");
    element.textContent = label;
    document.body.append(element);
    return element;
  };
  let trigger: HTMLButtonElement;
  let menu: HTMLDivElement;
  let entry: HTMLButtonElement;
  let field: HTMLInputElement;

  /** Closes the menu as a library does: it tells first, then removes it. */
  const close = () => {
    const event = new Event("closeAutoFocus", { cancelable: true });
    menu.addEventListener("closeAutoFocus", (told) =>
      returnMenuFocus(told, trigger)
    );
    menu.dispatchEvent(event);
    menu.remove();
    return event;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    trigger = button("Row actions");
    menu = document.createElement("div");
    entry = button("Rename");
    menu.append(entry);
    field = document.createElement("input");
    document.body.append(menu, field);
    entry.focus();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it("goes back to the trigger when nothing took it", () => {
    expect(close().defaultPrevented).toBe(true);
    vi.runAllTimers();
    expect(document.activeElement).toBe(trigger);
  });

  it("stays with a field that took it while the menu closed", () => {
    field.focus();
    close();
    vi.runAllTimers();
    expect(document.activeElement).toBe(field);
  });

  it("stays with a field that took it right after the menu closed", () => {
    close();
    field.focus();
    vi.runAllTimers();
    expect(document.activeElement).toBe(field);
  });

  it("leaves the page alone when the trigger has gone", () => {
    close();
    trigger.remove();
    vi.runAllTimers();
    expect(document.activeElement).toBe(document.body);
  });

  it("counts a focus inside the closing menu as nobody's", () => {
    expect(focusWasTaken(trigger, menu)).toBe(false);
    expect(focusWasTaken(trigger, null)).toBe(true);
    expect(focusWasTaken(null, menu)).toBe(false);
  });
});
