import { expect, it, vi } from "vitest";
import { h, nextTick, type VNodeChild } from "vue";

import { bvnAssistantControls } from "../src/assistant/controls";
import { BvnAssistantSheet } from "../src/assistant/Sheet";
import { firstTabbable, trapTab } from "../src/controls/focusTrap";
import { mount, node } from "./mount";

async function openSheet(children: () => VNodeChild): Promise<HTMLElement> {
  const outside = document.createElement("button");
  document.body.append(outside);
  outside.focus();
  mount(() =>
    h(BvnAssistantSheet, {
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
/** The offcanvas has finished showing its panel. */
async function shown(panel: HTMLElement): Promise<void> {
  await vi.waitFor(() => expect(panel.classList.contains("show")).toBe(true));
  await vi.waitFor(() =>
    expect(panel.classList.contains("showing")).toBe(false)
  );
}

it("moves focus to the conversation input once the offcanvas shows the panel", async () => {
  const panel = await openSheet(() => [
    h("button", { type: "button" }, "Menu"),
    h("textarea", { "data-adapttable-part": "assistant-input" }),
  ]);
  const input = node<HTMLElement>(
    panel,
    '[data-adapttable-part="assistant-input"]'
  );
  await shown(panel);
  await vi.waitFor(() => expect(document.activeElement).toBe(input));
});

it("focuses the first control when the panel has no conversation input", async () => {
  const panel = await openSheet(() => [
    h("button", { type: "button", disabled: true }, "Busy"),
    h("button", { type: "button" }, "Approve"),
  ]);
  await shown(panel);
  await vi.waitFor(() =>
    expect(document.activeElement?.textContent).toBe("Approve")
  );
});

it("focuses the panel itself when it holds no control", async () => {
  const panel = await openSheet(() => h("p", "Nothing to press"));
  await shown(panel);
  await vi.waitFor(() => expect(document.activeElement).toBe(panel));
});

it("keeps focus a reader already placed inside the panel", async () => {
  const panel = await openSheet(() => [
    h("button", { type: "button" }, "Details"),
    h("textarea", { "data-adapttable-part": "assistant-input" }),
  ]);
  const details = node<HTMLElement>(panel, "button");
  details.focus();
  await shown(panel);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(document.activeElement).toBe(details);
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

it("draws a warning badge with Bootstrap's contrast pair", () => {
  const view = mount(() =>
    bvnAssistantControls.Badge({
      label: "Needs review",
      part: "assistant-badge",
      tone: "warning",
    })
  );
  const badge = node<HTMLElement>(
    view.root,
    '[data-adapttable-part="assistant-badge"]'
  );
  expect(badge.classList.contains("text-bg-warning")).toBe(true);
});
