import type { ColumnDef } from "@adapttable/vue";
import { createApp, h, nextTick, type VNode } from "vue";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { DataTable } from "../src";
import { cards } from "../src/cards";
import { rowActions } from "../src/row-actions";
import { selection } from "../src/selection";
import { VuetifyEmpty, VuetifyError } from "../src/table/states";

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
const labelled: readonly ColumnDef<Person>[] = [
  { key: "team", header: "Team" },
  { key: "name", header: "Name" },
  { key: "city", header: "City" },
];
const cleanups: (() => void)[] = [];
function mount(render: () => VNode): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp({ setup: () => render }).use(
    createVuetify({
      ssr: true,
      icons: { defaultSet: "mdi", aliases, sets: { mdi } },
    })
  );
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
async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
}
const part = (name: string) => `[data-adapttable-part="${name}"]`;
function node(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new Error(`Missing ${selector}`);
  return found;
}

it("draws each row as a Vuetify card: title and select in the header, fields below, actions in the footer", async () => {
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
  await flush();
  const card = node(host, 'article[data-row-id="a"]');
  expect(card.classList.contains("v-card")).toBe(true);
  const header = node(card, ".v-card-item");
  expect(node(header, part("card-value")).textContent).toBe("Ada");
  expect(header.querySelector(part("checkbox"))).not.toBeNull();
  const body = node(card, ".v-card-text");
  expect(
    [...body.querySelectorAll(part("card-label"))].map(
      (label) => label.textContent
    )
  ).toEqual(["Team", "City"]);
  expect(body.textContent).not.toContain("Ada");
  const fields = node(body, part("card-fields"));
  expect(fields.querySelectorAll(part("card-row"))).toHaveLength(2);
  expect(
    node(card, ".v-card-actions").querySelector(part("card-actions"))
  ).not.toBeNull();
  expect(card.hasAttribute("data-selected")).toBe(true);
  expect(
    node(host, 'article[data-row-id="b"]').hasAttribute("data-selected")
  ).toBe(false);
});

it("leaves the header out when no column is unlabelled and nothing is selectable", async () => {
  const host = mount(() =>
    h(DataTable<Person>, {
      data: people,
      columns: labelled,
      rowKey: (row) => row.id,
      urlSync: false,
      features: [cards()],
      forceMobile: true,
    })
  );
  await flush();
  const card = node(host, 'article[data-row-id="a"]');
  expect(card.querySelector(".v-card-item")).toBeNull();
  expect(card.querySelectorAll(part("card-label"))).toHaveLength(3);
});

it("draws the empty table with Vuetify's empty state and its clear button", () => {
  const clear = vi.fn();
  const host = mount(() =>
    VuetifyEmpty({
      attrs: { role: "status", "data-adapttable-part": "empty" },
      message: "No rows match",
      clear: {
        attrs: { "data-adapttable-part": "empty-clear", onClick: clear },
        label: "Clear filters",
      },
    })
  );
  const empty = node(host, part("empty"));
  expect(empty.classList.contains("v-empty-state")).toBe(true);
  expect(empty.textContent).toContain("No rows match");
  const button = node(empty, part("empty-clear"));
  expect(button.classList.contains("v-btn")).toBe(true);
  button.click();
  expect(clear).toHaveBeenCalledOnce();
});

it("draws a failed load with Vuetify's error alert and its retry button", () => {
  const retry = vi.fn();
  const host = mount(() =>
    VuetifyError({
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
  expect(alert.classList.contains("v-alert")).toBe(true);
  expect(alert.getAttribute("role")).toBe("alert");
  expect(alert.textContent).toContain("Rows could not load");
  expect(alert.textContent).toContain("Check the connection");
  node(alert, part("retry-button")).click();
  expect(retry).toHaveBeenCalledOnce();
});
