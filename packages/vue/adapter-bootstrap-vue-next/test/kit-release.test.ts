import { afterEach, expect, it, vi } from "vitest";
import { h, nextTick, shallowRef } from "vue";

import { TableAssistant, type TableAssistantProps } from "../src/assistant";
import { BvnAssistantSheet } from "../src/assistant/Sheet";
import { BvnRowActions } from "../src/BvnRowActions";
import { FilterTreeBuilder } from "../src/filters";
import { BvnFilterSurface } from "../src/filters/BvnFilterSurface";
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
const part = (name: string) => `[data-adapttable-part="${name}"]`;

/**
 * Runs `reopen` in the same task the kit takes the closed content off the
 * page, which is before the animation frame in which the kit releases it.
 */
function reopenAsContentLeaves(selector: string, reopen: () => void) {
  return new Promise<void>((resolve) => {
    const watch = new MutationObserver(() => {
      if (document.querySelector(selector)) return;
      watch.disconnect();
      reopen();
      resolve();
    });
    watch.observe(document.body, { childList: true, subtree: true });
  });
}

it("opens the examples menu from a click in the frame its closed list is released", async () => {
  const run = vi.fn();
  const assistant: TableAssistantProps["assistant"] = {
    status: "ready",
    messages: [],
    draft: "",
    setDraft: vi.fn(),
    send: vi.fn(),
    stop: vi.fn(),
    suggestions: [{ id: "find", title: "Find Ada" }],
    runSuggestion: run,
  };
  mount(() =>
    h(TableAssistant, { assistant, open: true, onOpenChange: vi.fn() })
  );
  await settle();
  const trigger = node<HTMLButtonElement>(
    document,
    part("assistant-examples-menu")
  );
  trigger.click();
  await settle();
  const reopened = reopenAsContentLeaves('[role="menuitem"]', () =>
    trigger.click()
  );
  trigger.click();
  await reopened;
  // The kit renders the list a frame before it marks the trigger expanded.
  const item = await vi.waitFor(() => {
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    return node<HTMLElement>(document, '[role="menuitem"]');
  });
  item.click();
  await settle();
  expect(run).toHaveBeenCalledExactlyOnceWith("find");
});

it("opens the row actions menu from a click in the frame its closed list is released", async () => {
  const edit = vi.fn();
  mount(() =>
    h(BvnRowActions, {
      controls: [
        {
          key: "edit",
          label: "Edit",
          action: { key: "edit", label: "Edit" },
          attrs: { onClick: edit },
        },
      ],
      layout: "menu",
      label: "Row actions",
      classNames: {},
    })
  );
  await settle();
  const trigger = node<HTMLButtonElement>(
    document,
    part("row-actions-trigger")
  );
  trigger.click();
  await settle();
  const reopened = reopenAsContentLeaves('[role="menuitem"]', () =>
    trigger.click()
  );
  trigger.click();
  await reopened;
  const item = await vi.waitFor(() =>
    node<HTMLElement>(document, '[role="menuitem"]')
  );
  item.click();
  await settle();
  expect(edit).toHaveBeenCalledTimes(1);
});

it("shows the assistant sheet when it reopens in the frame its closed content is released", async () => {
  const open = shallowRef(true);
  mount(() =>
    h(BvnAssistantSheet, {
      open: open.value,
      label: "Assistant",
      part: "assistant-sheet",
      dir: "ltr",
      onClose: vi.fn(),
      children: [h("textarea", { "data-adapttable-part": "assistant-input" })],
    })
  );
  await settle();
  node(document, part("assistant-input"));
  const reopened = reopenAsContentLeaves(part("assistant-input"), () => {
    open.value = true;
  });
  open.value = false;
  await reopened;
  const input = await vi.waitFor(() =>
    node<HTMLElement>(document, part("assistant-input"))
  );
  expect(input.isConnected).toBe(true);
});

it("shows a filter group's fields when it expands in the frame its collapsed fields are released", async () => {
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
  const field = `${part("filter-tree")} ${part("filter-field")}`;
  node(root, field);
  const reopened = reopenAsContentLeaves(field, () => summary.click());
  summary.click();
  await reopened;
  await vi.waitFor(() => node(root, field));
  expect(summary.getAttribute("aria-expanded")).toBe("true");
});

it("shows the filter drawer when it reopens in the frame its closed content is released", async () => {
  const anchor = document.createElement("button");
  document.body.append(anchor);
  stops.push(() => anchor.remove());
  const open = shallowRef(true);
  mount(() =>
    h(BvnFilterSurface, {
      open: open.value,
      modal: true,
      anchor,
      label: "Filter records",
      dir: "ltr",
      onClose: vi.fn(),
      children: h("input", { "data-adapttable-part": "filter-input" }),
    })
  );
  await settle();
  node(document, part("filter-input"));
  const reopened = reopenAsContentLeaves(part("filter-input"), () => {
    open.value = true;
  });
  open.value = false;
  await reopened;
  const input = await vi.waitFor(() =>
    node<HTMLElement>(document, part("filter-input"))
  );
  expect(input.isConnected).toBe(true);
});
