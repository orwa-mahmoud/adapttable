import type { ColumnDef } from "@adapttable/vue";
import { afterEach, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, type VNode } from "vue";

import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowActions } from "../src/row-actions";
import { selection } from "../src/selection";
import { ShadcnEmpty, ShadcnError } from "../src/states";

interface Person {
  id: string;
  name: string;
  team: string;
  city: string;
}
const people: readonly Person[] = [
  { id: "a", name: "Ada", team: "Platform", city: "Leeds" },
  { id: "b", name: "Bea", team: "Design", city: "York" },
];
const columns: readonly ColumnDef<Person>[] = [
  { key: "team", header: "Team" },
  { key: "name", header: "Name", mobileLabel: "" },
  { key: "city", header: "City" },
];
const cleanups: (() => void)[] = [];
function mount(render: () => VNode): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(defineComponent({ setup: () => render }));
  app.mount(host);
  cleanups.push(() => {
    app.unmount();
    host.remove();
  });
  return host;
}
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});
const part = (name: string) => `[data-adapttable-part="${name}"]`;
function node(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new Error(`Missing ${selector}`);
  return found;
}

it("draws each row as a shadcn-vue card: title and select in CardHeader, fields in CardContent, actions in CardFooter", async () => {
  const host = mount(() =>
    h(DataTable<Person>, {
      data: people,
      columns,
      rowKey: (row) => row.id,
      urlSync: false,
      forceMobile: true,
      features: [
        cards(),
        selection({ defaultSelectedIds: ["a"] }),
        rowActions<Person>([{ key: "open", label: "Open", onClick: vi.fn() }]),
      ],
    })
  );
  await nextTick();
  await nextTick();
  const card = node(host, 'article[data-row-id="a"]');
  expect(card.dataset.slot).toBe("card");
  const header = node(card, '[data-slot="card-header"]');
  expect(node(header, part("card-value")).textContent).toBe("Ada");
  expect(header.querySelector(part("checkbox"))).not.toBeNull();
  const body = node(card, '[data-slot="card-content"]');
  expect(
    [...body.querySelectorAll(part("card-label"))].map(
      (label) => label.textContent
    )
  ).toEqual(["Team", "City"]);
  expect(
    node(card, '[data-slot="card-footer"]').querySelector(part("card-actions"))
  ).not.toBeNull();
  expect(card.hasAttribute("data-selected")).toBe(true);
});

it("draws the empty table with shadcn-vue's empty state and its clear button", () => {
  const clear = vi.fn();
  const host = mount(() =>
    ShadcnEmpty({
      attrs: { role: "status", "data-adapttable-part": "empty" },
      message: "No rows match",
      clear: {
        attrs: { "data-adapttable-part": "empty-clear", onClick: clear },
        label: "Clear filters",
      },
    })
  );
  const empty = node(host, part("empty"));
  expect(empty.dataset.slot).toBe("empty");
  expect(empty.textContent).toContain("No rows match");
  const button = node(empty, part("empty-clear"));
  expect(button.dataset.slot).toBe("button");
  button.click();
  expect(clear).toHaveBeenCalledOnce();
});

it("draws a failed load with shadcn-vue's alert and its retry button", () => {
  const retry = vi.fn();
  const host = mount(() =>
    ShadcnError({
      attrs: { role: "alert", "data-adapttable-part": "error" },
      title: "Rows could not load",
      message: "Check the connection and try again.",
      retry: {
        attrs: { "data-adapttable-part": "retry-button", onClick: retry },
        label: "Retry",
      },
    })
  );
  const alert = node(host, part("error"));
  expect(alert.dataset.slot).toBe("alert");
  expect(alert.getAttribute("role")).toBe("alert");
  expect(alert.textContent).toContain("Rows could not load");
  expect(alert.textContent).toContain("Check the connection");
  node(alert, part("retry-button")).click();
  expect(retry).toHaveBeenCalledOnce();
});
