import { afterEach, expect, it, vi } from "vitest";
import {
  defineComponent,
  getCurrentInstance,
  h,
  nextTick,
  shallowRef,
} from "vue";

import { DataTable } from "../src";
import { TableAssistant, type TableAssistantProps } from "../src/assistant";
import { BvnAssistantSheet } from "../src/assistant/Sheet";
import { useBvnConfirm } from "../src/bvnConfirm";
import { cellNavigation } from "../src/cell-navigation";
import { contextMenu } from "../src/context-menu";
import BvnInput from "../src/controls/BvnInput.vue";
import { focusControlRef } from "../src/controls/focusRef";
import { trapTab } from "../src/controls/focusTrap";
import { eventHandlers } from "../src/controls/handlers";
import { FilterTreeBuilder } from "../src/filters";
import { PivotPanel, type PivotPanelProps } from "../src/pivot";
import { sidePanel } from "../src/side-panel";
import { KIT_MOTION_MS, mount as mountApp, node } from "./mount";

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.replaceChildren();
});
async function settle() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, KIT_MOTION_MS));
  await nextTick();
}
function mount(render: () => ReturnType<typeof h>) {
  const view = mountApp(render);
  stops.push(view.unmount);
  return view.root;
}
function press(target: Element, key: string) {
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      keyCode: key === "Escape" ? 27 : undefined,
      which: key === "Escape" ? 27 : undefined,
      bubbles: true,
      cancelable: true,
    })
  );
}
const part = (name: string) => `[data-adapttable-part="${name}"]`;

it("opens and closes a filter group from its disclosure button", async () => {
  const root = mount(() =>
    h(FilterTreeBuilder<{ name: string }>, {
      defs: [{ key: "name", type: "text" }],
      source: {
        filterTree: { combinator: "and", conditions: [] },
        setFilterTree: () => undefined,
      },
      defaultExpanded: true,
    })
  );
  await settle();
  const summary = node<HTMLButtonElement>(root, part("filter-tree-summary"));
  expect(summary.classList.contains("btn")).toBe(true);
  expect(summary.getAttribute("aria-expanded")).toBe("true");
  summary.click();
  await settle();
  expect(summary.getAttribute("aria-expanded")).toBe("false");
  summary.click();
  await settle();
  expect(summary.getAttribute("aria-expanded")).toBe("true");
});

it("leaves an inner menu's Escape to that menu and asks once to close on its own", async () => {
  const close = vi.fn();
  mount(() =>
    h(BvnAssistantSheet, {
      open: true,
      label: "Assistant",
      part: "assistant-sheet",
      dir: "ltr",
      onClose: close,
      children: [
        h("ul", { role: "menu" }, [h("li", { role: "menuitem" }, "Inner")]),
        h("textarea", { "data-adapttable-part": "assistant-input" }),
      ],
    })
  );
  await settle();
  const sheet = node<HTMLElement>(document, part("assistant-sheet"));
  press(node(sheet, '[role="menuitem"]'), "Escape");
  await settle();
  expect(close).not.toHaveBeenCalled();
  press(node(sheet, part("assistant-input")), "Escape");
  await settle();
  expect(close).toHaveBeenCalledTimes(1);
});

it("keeps the sheet open for a composing or handled Escape, holds Tab, and asks to close from the backdrop", async () => {
  const close = vi.fn();
  mount(() =>
    h(BvnAssistantSheet, {
      open: true,
      label: "Assistant",
      part: "assistant-sheet",
      dir: "ltr",
      onClose: close,
      children: [
        h("button", { type: "button" }, "First"),
        h("textarea", { "data-adapttable-part": "assistant-input" }),
      ],
    })
  );
  await settle();
  const sheet = node<HTMLElement>(document, part("assistant-sheet"));
  const input = node<HTMLTextAreaElement>(sheet, part("assistant-input"));
  input.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "Escape",
      isComposing: true,
      bubbles: true,
      cancelable: true,
    })
  );
  const handled = new KeyboardEvent("keydown", {
    key: "Escape",
    bubbles: true,
    cancelable: true,
  });
  handled.preventDefault();
  input.dispatchEvent(handled);
  await settle();
  expect(close).not.toHaveBeenCalled();
  input.focus();
  const tab = new KeyboardEvent("keydown", {
    key: "Tab",
    bubbles: true,
    cancelable: true,
  });
  input.dispatchEvent(tab);
  expect(tab.defaultPrevented).toBe(true);
  expect(document.activeElement).toBe(node(sheet, "button"));
  const backdrop = node<HTMLElement>(document, ".offcanvas-backdrop");
  for (const type of ["mousedown", "mouseup", "click"])
    backdrop.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));
  await settle();
  expect(close).toHaveBeenCalledTimes(1);
  expect(node(document, part("assistant-sheet"))).toBe(sheet);
});

it("closes the examples menu from its own trigger without closing the assistant", async () => {
  const changed = vi.fn();
  const run = vi.fn();
  const assistant: TableAssistantProps["assistant"] = {
    status: "ready",
    messages: [],
    draft: "",
    setDraft: vi.fn(),
    send: vi.fn(),
    stop: vi.fn(),
    suggestions: [
      { id: "find", title: "Find Ada", description: "Show a matching row" },
    ],
    runSuggestion: run,
  };
  mount(() =>
    h(TableAssistant, { assistant, open: true, onOpenChange: changed })
  );
  await settle();
  const trigger = node<HTMLButtonElement>(
    document,
    part("assistant-examples-menu")
  );
  trigger.focus();
  trigger.click();
  await settle();
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  press(trigger, "Escape");
  await settle();
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
  expect(changed).not.toHaveBeenCalled();
  // The dropdown finishes hiding after its fade, and only then opens again.
  await vi.waitFor(() =>
    expect(document.querySelector('[role="menuitem"]')).toBeNull()
  );
  trigger.click();
  // The list's items render once the dropdown has opened.
  const item = await vi.waitFor(() =>
    node<HTMLElement>(document, '[role="menuitem"]')
  );
  item.click();
  await settle();
  expect(run).toHaveBeenCalledExactlyOnceWith("find");
});

it("reports a number field's text and keeps the host's value", async () => {
  const change = vi.fn();
  const root = mount(() =>
    h(BvnInput, { value: "2", type: "number", onChange: change })
  );
  await settle();
  const input = node<HTMLInputElement>(root, 'input[type="number"]');
  expect(input.classList.contains("form-control")).toBe(true);
  input.value = "7";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle();
  expect(change).toHaveBeenLastCalledWith("7");
  expect(input.value).toBe("2");
});

it("disables adding when every field is placed and changes a measure's aggregation", async () => {
  const change = vi.fn();
  const config: PivotPanelProps["config"] = {
    rows: ["team", "amount"],
    columns: [],
    measures: [{ key: "amount", agg: "sum" }],
  };
  mount(() =>
    h(PivotPanel, {
      config,
      fields: [
        { key: "team", label: "Team" },
        { key: "amount", label: "Amount" },
      ],
      onChange: change,
    })
  );
  await settle();
  const add = node<HTMLSelectElement>(document, '[data-zone="rows"] select');
  expect(add.disabled).toBe(true);
  const aggregation = [
    ...document.querySelectorAll<HTMLSelectElement>(
      '[data-zone="measures"] select'
    ),
  ].find((select) => !select.disabled);
  if (!aggregation) throw new Error("Missing the aggregation select");
  const other = [...aggregation.options].find(
    (option) => option.value !== aggregation.value && option.value !== ""
  );
  if (!other) throw new Error("Missing another aggregation");
  aggregation.value = other.value;
  aggregation.dispatchEvent(new Event("change", { bubbles: true }));
  await settle();
  expect(change).toHaveBeenCalledTimes(1);
  const [next] = change.mock.calls[0] as [PivotPanelProps["config"]];
  expect(next.rows).toEqual(["team", "amount"]);
  expect(next.measures[0]?.key).toBe("amount");
  expect(next.measures[0]?.agg).not.toBe("sum");
});

it("draws a context menu and a side panel for a table that names no classes", async () => {
  const selected = vi.fn();
  const open = shallowRef<string | null>("notes");
  const root = mount(() =>
    h(DataTable<{ id: string; name: string }>, {
      data: [{ id: "a", name: "Ada" }],
      columns: [{ key: "name" }],
      rowKey: (row) => row.id,
      urlSync: false,
      forceMobile: false,
      features: [
        cellNavigation(),
        contextMenu<{ id: string; name: string }>({
          items: () => [
            { key: "inspect", label: "Inspect", onSelect: selected },
          ],
        }),
        sidePanel({
          open,
          onOpenChange: (value) => {
            open.value = value;
          },
          panels: [{ key: "notes", label: "Notes", content: "Panel body" }],
        }),
      ],
    })
  );
  await settle();
  expect(node(root, part("side-panel")).textContent).toContain("Panel body");
  const cell = node<HTMLElement>(root, part("cell"));
  cell.focus();
  cell.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "F10",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    })
  );
  await settle();
  // The table's own commands come first; the host's command follows them.
  const item = [
    ...document.querySelectorAll<HTMLElement>(part("context-menu-item")),
  ].find((node) => node.textContent?.trim() === "Inspect");
  if (!item) throw new Error("Missing Inspect");
  expect(item.classList.contains("dropdown-item")).toBe(true);
  item.click();
  await vi.waitFor(() => expect(selected).toHaveBeenCalledTimes(1));
});

it("collects every listener Vue hands over for one event", () => {
  const first = vi.fn();
  const second = vi.fn();
  expect(eventHandlers<MouseEvent>([first, "not a listener", second])).toEqual([
    first,
    second,
  ]);
  expect(eventHandlers<MouseEvent>(first)).toEqual([first]);
  expect(eventHandlers<MouseEvent>(undefined)).toEqual([]);
});

it("opens no confirmation for an inactive table and returns focus only to a connected opener", async () => {
  const live = shallowRef(false);
  const confirmed = vi.fn();
  const handler: { current?: ReturnType<typeof useBvnConfirm> } = {};
  const Host = defineComponent(() => {
    const appContext = getCurrentInstance()?.appContext;
    handler.current = useBvnConfirm(() => ({ active: live.value, appContext }));
    return () => h("span");
  });
  mount(() => h(Host));
  await settle();
  const request = {
    title: "Delete record",
    message: "Remove it?",
    confirmLabel: "Delete",
    cancelLabel: "Keep",
    onConfirm: confirmed,
  };
  handler.current?.(request);
  await settle();
  expect(document.querySelector(part("confirm-dialog"))).toBeNull();
  live.value = true;
  const opener = document.createElement("button");
  document.body.append(opener);
  opener.focus();
  handler.current?.(request);
  await settle();
  const dialog = node<HTMLElement>(document, part("confirm-dialog"));
  opener.remove();
  node<HTMLButtonElement>(dialog, ".modal-footer button").click();
  await vi.waitFor(() =>
    expect(document.querySelector(part("confirm-dialog"))).toBeNull()
  );
  expect(document.activeElement).not.toBe(opener);
  expect(confirmed).not.toHaveBeenCalled();
});

it("wraps Shift+Tab from the first control to the last and leaves Tab between controls alone", () => {
  const panel = document.createElement("div");
  panel.innerHTML =
    "<button>First</button><button>Middle</button><button>Last</button>";
  document.body.append(panel);
  const [first, middle, last] = [...panel.querySelectorAll("button")];
  first?.focus();
  const back = new KeyboardEvent("keydown", {
    key: "Tab",
    shiftKey: true,
    cancelable: true,
  });
  expect(trapTab(back, panel)).toBe(true);
  expect(back.defaultPrevented).toBe(true);
  expect(document.activeElement).toBe(last);
  middle?.focus();
  const forward = new KeyboardEvent("keydown", {
    key: "Tab",
    cancelable: true,
  });
  expect(trapTab(forward, panel)).toBe(false);
  expect(forward.defaultPrevented).toBe(false);
});

it("keeps a control's focus handle and names a control that has none", () => {
  const set = vi.fn();
  const ref = focusControlRef(set);
  if (typeof ref !== "function") throw new Error("Expected a function ref");
  const target = { focus: vi.fn() };
  ref(target as never, {});
  expect(set).toHaveBeenLastCalledWith(target);
  ref(null, {});
  expect(set).toHaveBeenLastCalledWith(null);
  expect(() => ref({} as never, {})).toThrow(
    "BootstrapVue Next control must expose its supported focus method"
  );
});
