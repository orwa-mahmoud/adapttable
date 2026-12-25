import type { ColumnDef } from "@adapttable/vue";
import { mount } from "@vue/test-utils";
import { Quasar } from "quasar";
import { afterEach, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, type VNode } from "vue";

import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowActions } from "../src/row-actions";
import { selection } from "../src/selection";
import { QuasarEmpty, QuasarError } from "../src/table/states";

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
const wrappers: ReturnType<typeof mount>[] = [];
function render(content: () => VNode): HTMLElement {
  const wrapper = mount(
    defineComponent(() => content),
    { attachTo: document.body, global: { plugins: [Quasar] } }
  );
  wrappers.push(wrapper);
  return wrapper.element.parentElement ?? document.body;
}
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
});
const part = (name: string) => `[data-adapttable-part="${name}"]`;
function node(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new Error(`Missing ${selector}`);
  return found;
}

it("draws each row as a Quasar card: title and select in the header, fields below, actions under a separator", async () => {
  const host = render(() =>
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
  expect(card.classList.contains("q-card")).toBe(true);
  const header = node(card, ".adapttable-quasar-card-header");
  expect(header.classList.contains("q-card__section")).toBe(true);
  expect(node(header, part("card-value")).textContent).toBe("Ada");
  expect(header.querySelector(part("checkbox"))).not.toBeNull();
  const body = node(card, ".adapttable-quasar-card-body");
  expect(
    [...body.querySelectorAll(part("card-label"))].map(
      (label) => label.textContent
    )
  ).toEqual(["Team", "City"]);
  expect(card.querySelector(".q-separator")).not.toBeNull();
  expect(
    node(card, ".q-card__actions").querySelector(part("card-actions"))
  ).not.toBeNull();
  expect(card.hasAttribute("data-selected")).toBe(true);
});

it("draws the empty table with Quasar's banner and its clear button", async () => {
  const clear = vi.fn();
  const host = render(() =>
    QuasarEmpty({
      attrs: { role: "status", "data-adapttable-part": "empty" },
      message: "No rows match",
      clear: {
        attrs: { "data-adapttable-part": "empty-clear", onClick: clear },
        label: "Clear filters",
      },
    })
  );
  const empty = node(host, part("empty"));
  expect(empty.classList.contains("q-banner")).toBe(true);
  expect(empty.getAttribute("role")).toBe("status");
  expect(empty.textContent).toContain("No rows match");
  const button = node(empty, part("empty-clear"));
  expect(button.classList.contains("q-btn")).toBe(true);
  button.click();
  await nextTick();
  expect(clear).toHaveBeenCalledOnce();
});

it("draws a failed load with Quasar's banner and its retry button", async () => {
  const retry = vi.fn();
  const host = render(() =>
    QuasarError({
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
  expect(alert.classList.contains("q-banner")).toBe(true);
  expect(alert.getAttribute("role")).toBe("alert");
  expect(alert.textContent).toContain("Rows could not load");
  expect(alert.textContent).toContain("Check the connection");
  node(alert, part("retry-button")).click();
  await nextTick();
  expect(retry).toHaveBeenCalledOnce();
});
