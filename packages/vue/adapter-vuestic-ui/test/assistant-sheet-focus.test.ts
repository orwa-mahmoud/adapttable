import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { h, nextTick, type VNodeChild } from "vue";

import { vuesticAssistantControls } from "../src/assistant/controls";
import { VuesticAssistantSheet } from "../src/assistant/Sheet";
import { firstTabbable, trapTab } from "../src/controls/focusTrap";
import { mount, node } from "./mount";

interface ObserverRecord {
  readonly callback: () => void;
  observed: number;
  disconnected: boolean;
}
/** Observers the sheet creates, so a test can report the panel's first layout. */
const observers: ObserverRecord[] = [];
class Observer {
  readonly record: ObserverRecord;
  constructor(callback: () => void) {
    this.record = { callback, observed: 0, disconnected: false };
    observers.push(this.record);
  }
  observe() {
    this.record.observed += 1;
  }
  disconnect() {
    this.record.disconnected = true;
  }
}

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal("ResizeObserver", Observer);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function openSheet(children: () => VNodeChild): Promise<HTMLElement> {
  const outside = document.createElement("button");
  document.body.append(outside);
  outside.focus();
  mount(() =>
    h(VuesticAssistantSheet, {
      open: true,
      label: "Assistant",
      part: "assistant-sheet",
      dir: "ltr",
      onClose: vi.fn(),
      children: children(),
    })
  );
  await nextTick();
  await nextTick();
  return node<HTMLElement>(
    document,
    '[data-adapttable-part="assistant-sheet"]'
  );
}

/** The drawer has laid the panel out: it now has a box to focus inside. */
function render(panel: HTMLElement): void {
  vi.spyOn(panel, "getClientRects").mockReturnValue([
    new DOMRect(0, 0, 320, 600),
  ] as unknown as DOMRectList);
  observers.at(-1)?.callback();
}

it("moves focus to the conversation input once the drawer shows the panel", async () => {
  const panel = await openSheet(() => [
    h("button", { type: "button" }, "Menu"),
    h("textarea", { "data-adapttable-part": "assistant-input" }),
  ]);
  const input = node<HTMLElement>(
    panel,
    '[data-adapttable-part="assistant-input"]'
  );
  observers.at(-1)?.callback();
  expect(document.activeElement).not.toBe(input);
  expect(observers.at(-1)?.disconnected).toBe(false);
  render(panel);
  expect(document.activeElement).toBe(input);
  expect(observers.at(-1)?.disconnected).toBe(true);
});

it("focuses the first control when the panel has no conversation input", async () => {
  const panel = await openSheet(() => [
    h("button", { type: "button", disabled: true }, "Busy"),
    h("button", { type: "button" }, "Approve"),
  ]);
  render(panel);
  expect(document.activeElement?.textContent).toBe("Approve");
});

it("focuses the panel itself when it holds no control", async () => {
  const panel = await openSheet(() => h("p", "Nothing to press"));
  render(panel);
  expect(document.activeElement).toBe(panel);
});

it("keeps focus a reader already placed inside the panel", async () => {
  const panel = await openSheet(() => [
    h("button", { type: "button" }, "Details"),
    h("textarea", { "data-adapttable-part": "assistant-input" }),
  ]);
  const details = node<HTMLElement>(panel, "button");
  details.focus();
  render(panel);
  expect(document.activeElement).toBe(details);
});

it("keeps focus on the modal panel where the browser has no ResizeObserver", async () => {
  vi.stubGlobal("ResizeObserver", undefined);
  const panel = await openSheet(() =>
    h("textarea", { "data-adapttable-part": "assistant-input" })
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(observers).toHaveLength(0);
  // Vuestic UI's modal takes focus into the panel as it opens; without a
  // layout signal the sheet does not move it on to the input.
  expect(document.activeElement).toBe(panel);
});

it("finds the first enabled, visible control a reader can Tab to", () => {
  const panel = document.createElement("div");
  panel.innerHTML =
    '<button disabled>Off</button><span hidden><button>Hidden</button></span><a href="#x">Link</a><button>Last</button>';
  expect(firstTabbable(panel)?.textContent).toBe("Link");
  expect(firstTabbable(document.createElement("div"))).toBeUndefined();
});

it("keeps Tab on the panel when it holds no control", () => {
  const panel = document.createElement("div");
  panel.tabIndex = -1;
  document.body.append(panel);
  const event = new KeyboardEvent("keydown", { key: "Tab", cancelable: true });
  expect(trapTab(event, panel)).toBe(true);
  expect(event.defaultPrevented).toBe(true);
  expect(document.activeElement).toBe(panel);
  panel.remove();
});

it("reads a warning badge in the surface's own text color", () => {
  const view = mount(() =>
    vuesticAssistantControls.Badge({
      label: "Needs review",
      part: "assistant-badge",
      tone: "warning",
    })
  );
  const badge = node<HTMLElement>(
    view.root,
    '[data-adapttable-part="assistant-badge"]'
  );
  expect(badge.style.color).toBe("inherit");
});
