import { afterEach, describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, shallowRef } from "vue";

import {
  finishOverlayFocus,
  inOwnPopup,
  rtlScrollbarGutter,
  trapTab,
  useOutsideDismiss,
} from "../src/layout/overlayFocus";

afterEach(() => document.body.replaceChildren());

function add<T extends keyof HTMLElementTagNameMap>(
  tag: T,
  parent: HTMLElement = document.body
): HTMLElementTagNameMap[T] {
  const element = document.createElement(tag);
  parent.append(element);
  return element;
}

describe("trapTab", () => {
  function tab(panel: HTMLElement, shiftKey = false, ignore?: string) {
    const event = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey,
      cancelable: true,
    });
    return { moved: trapTab(event, panel, ignore), event };
  }

  it("turns round at both ends of the panel and leaves the steps between to the browser", () => {
    const panel = add("div");
    const [first, middle, last] = [1, 2, 3].map(() => add("button", panel));
    last!.focus();
    const forward = tab(panel);
    expect(forward.moved).toBe(true);
    expect(forward.event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(tab(panel, true).moved).toBe(true);
    expect(document.activeElement).toBe(last);
    middle!.focus();
    const between = tab(panel);
    expect(between.moved).toBe(false);
    expect(between.event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(middle);
  });

  it("holds focus on a panel with nothing to tab to", () => {
    const panel = add("div");
    panel.tabIndex = -1;
    add("button", panel).disabled = true;
    add("input", panel).hidden = true;
    expect(tab(panel).moved).toBe(true);
    expect(document.activeElement).toBe(panel);
  });

  it("passes over the stops a kit adds for itself", () => {
    const panel = add("div");
    const sentinel = add("span", panel);
    sentinel.tabIndex = 0;
    sentinel.dataset.sentinel = "";
    const first = add("button", panel);
    const last = add("button", panel);
    last.focus();
    tab(panel, false, "[data-sentinel]");
    expect(document.activeElement).toBe(first);
  });
});

describe("finishOverlayFocus", () => {
  function overlay() {
    const page = add("div");
    const opener = add("button", page);
    const outside = add("button", page);
    const surface = add("div");
    add("input", surface).focus();
    return { page, opener, outside, surface };
  }

  it("gives focus back to the control that opened the overlay", async () => {
    const { opener, surface } = overlay();
    finishOverlayFocus(opener, surface, () => true);
    surface.remove();
    await nextTick();
    expect(document.activeElement).toBe(opener);
  });

  it("leaves focus where the reader moved it", async () => {
    const { opener, outside, surface } = overlay();
    finishOverlayFocus(opener, surface, () => true);
    surface.remove();
    outside.focus();
    await nextTick();
    expect(document.activeElement).toBe(outside);
  });

  it.each<[string, (parts: ReturnType<typeof overlay>) => void]>([
    ["disabled", ({ opener }) => (opener.disabled = true)],
    ["hidden", ({ page }) => (page.hidden = true)],
    ["not displayed", ({ page }) => (page.style.display = "none")],
    ["inert", ({ page }) => page.setAttribute("inert", "")],
    [
      "behind another modal",
      ({ page }) => add("div", page).setAttribute("aria-modal", "true"),
    ],
  ])("does not focus an opener that is %s", async (_state, change) => {
    const parts = overlay();
    finishOverlayFocus(parts.opener, parts.surface, () => true);
    parts.surface.remove();
    change(parts);
    await nextTick();
    expect(document.activeElement).toBe(document.body);
  });
});

describe("useOutsideDismiss", () => {
  it("answers a press outside the panel while it is open, and none after its scope ends", async () => {
    const panel = add("div");
    const inner = add("button", panel);
    const outside = add("button");
    const open = shallowRef(false);
    const dismiss = vi.fn();
    const scope = effectScope();
    scope.run(() =>
      useOutsideDismiss(
        () => open.value,
        () => document,
        () => [panel, null],
        dismiss
      )
    );
    const press = (target: HTMLElement) =>
      target.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await nextTick();
    press(outside);
    expect(dismiss).not.toHaveBeenCalled();
    open.value = true;
    await nextTick();
    press(inner);
    expect(dismiss).not.toHaveBeenCalled();
    press(outside);
    expect(dismiss).toHaveBeenCalledOnce();
    scope.stop();
    press(outside);
    expect(dismiss).toHaveBeenCalledOnce();
  });
});

describe("rtlScrollbarGutter", () => {
  it("is the width the page keeps for its scrollbar, in right-to-left only", () => {
    vi.spyOn(document.documentElement, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ width: window.innerWidth - 15 })
    );
    expect(rtlScrollbarGutter("rtl", window)).toBe("15px");
    expect(rtlScrollbarGutter("ltr", window)).toBe("0px");
    expect(rtlScrollbarGutter("rtl", undefined)).toBe("0px");
    vi.restoreAllMocks();
  });
});

it("knows the popup a field of the panel opened from the rest of the page", () => {
  const page = document.createElement("div");
  page.innerHTML = `
    <section><input aria-controls="list"><input aria-controls="gone"></section>
    <div class="popup"><b></b><ul id="list"><li></li></ul></div>
    <div class="popup"><ul id="other"><li></li></ul></div>`;
  document.body.append(page);
  const at = (selector: string) => page.querySelector(selector);
  const panel = at("section");
  expect(inOwnPopup(panel, at("#list li"))).toBe(true);
  // The popup's edge, when the field names only the list in it.
  expect(inOwnPopup(panel, at(".popup b"))).toBe(false);
  expect(inOwnPopup(panel, at(".popup b"), ".popup")).toBe(true);
  expect(inOwnPopup(panel, at("#other li"), ".popup")).toBe(false);
  expect(inOwnPopup(panel, document.body, ".popup")).toBe(false);
  expect(inOwnPopup(null, at("#list li"))).toBe(false);
  page.remove();
});
