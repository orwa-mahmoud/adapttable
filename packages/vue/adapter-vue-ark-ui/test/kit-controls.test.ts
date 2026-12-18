import { afterEach, expect, it, vi } from "vitest";
import { createApp, h, nextTick, shallowRef, type VNodeChild } from "vue";

import { DataTable } from "../src";
import { cellNavigation } from "../src/cell-navigation";
import { contextMenu } from "../src/context-menu";
import { PivotPanel, type PivotPanelProps } from "../src/pivot";
import { SavedViewsPanel } from "../src/saved-views";
import { chooseWithKeyboard } from "./ark";

const stops: (() => void)[] = [];
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  document.body.replaceChildren();
});
async function flush() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 25));
  await nextTick();
}
function mount(render: () => VNodeChild) {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({ render });
  app.mount(host);
  stops.push(() => app.unmount());
  return host;
}
function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
async function key(target: HTMLElement, value: string, init = {}) {
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: value,
      bubbles: true,
      cancelable: true,
      ...init,
    })
  );
  await flush();
}

it("marks a destructive context command for the kit's danger styling", async () => {
  mount(() =>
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
            { key: "copy", label: "Copy", onSelect: vi.fn() },
            { key: "delete", label: "Delete", danger: true, onSelect: vi.fn() },
          ],
        }),
      ],
    })
  );
  await flush();
  const cell = element<HTMLElement>('[data-adapttable-part="cell"]');
  cell.focus();
  await key(cell, "F10", { shiftKey: true });
  const items = [
    ...document.querySelectorAll<HTMLElement>(
      '[data-adapttable-part="context-menu-item"]'
    ),
  ];
  const byLabel = (label: string) =>
    items.find((item) => item.textContent === label);
  expect(byLabel("Delete")?.hasAttribute("data-danger")).toBe(true);
  expect(byLabel("Copy")?.hasAttribute("data-danger")).toBe(false);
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
  await flush();
  const add = element<HTMLButtonElement>(
    '[data-zone="rows"] [role="combobox"]'
  );
  expect(add.disabled).toBe(true);
  const aggregation = [
    ...document.querySelectorAll<HTMLButtonElement>(
      '[data-zone="measures"] [role="combobox"]'
    ),
  ].find((trigger) => !trigger.disabled);
  if (!aggregation) throw new Error("Missing the aggregation select");
  const current = aggregation.textContent?.trim();
  aggregation.focus();
  await key(aggregation, "ArrowDown");
  const other = [
    ...document.querySelectorAll<HTMLElement>('[role="option"]'),
  ].find((option) => option.textContent?.trim() !== current);
  if (!other) throw new Error("Missing another aggregation");
  await chooseWithKeyboard(other);
  expect(change).toHaveBeenCalledTimes(1);
  const [next] = change.mock.calls[0] as [PivotPanelProps["config"]];
  expect(next.rows).toEqual(["team", "amount"]);
  expect(next.measures).toHaveLength(1);
  expect(next.measures[0]?.key).toBe("amount");
  expect(next.measures[0]?.agg).not.toBe("sum");
});

it("joins the panel's own class with the table's saved-views class", async () => {
  const names = shallowRef<{ viewsPanel?: string }>({});
  mount(() =>
    h(SavedViewsPanel, {
      views: [{ name: "First", search: "" }],
      className: "host-panel",
      classNames: names.value,
      onApply: vi.fn(),
      onRename: vi.fn(),
      onMove: vi.fn(),
      onSetDefault: vi.fn(),
      onRemove: vi.fn(),
    })
  );
  await flush();
  const panel = () =>
    element<HTMLElement>('[data-adapttable-part="saved-views-panel"]');
  expect(panel().className).toBe("host-panel");
  names.value = { viewsPanel: "table-panel" };
  await flush();
  expect(panel().classList.contains("host-panel")).toBe(true);
  expect(panel().classList.contains("table-panel")).toBe(true);
});
