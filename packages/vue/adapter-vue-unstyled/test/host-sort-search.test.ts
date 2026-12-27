import { useSearch, useSort, useTableLink } from "@adapttable/vue/features";
import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import { DataTable, type DataTableProps } from "../src";
import { urlState } from "../src/url-state";

interface Invoice {
  id: string;
  customer: string;
  date: string;
  amount: number;
}

const ROWS: Invoice[] = [
  { id: "1", customer: "Ada", date: "2024-01-10", amount: 30 },
  { id: "2", customer: "Grace", date: "2024-03-02", amount: 10 },
  { id: "3", customer: "Linus", date: "2024-02-20", amount: 20 },
];

const COLUMNS = [
  { key: "customer", header: "Customer" },
  { key: "date", header: "Date", sortable: true },
  { key: "amount", header: "Amount", sortable: true },
];

function memorySearch(initial = "") {
  let search = initial;
  return {
    getSearch: () => search,
    setSearch(next: string) {
      search = next.replace(/^\?/, "");
    },
    subscribe() {
      return () => undefined;
    },
  };
}

const releases: (() => void)[] = [];
afterEach(() => {
  releases.splice(0).forEach((release) => release());
});

function mount(setup: () => () => ReturnType<typeof h>) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(defineComponent({ setup }));
  app.mount(root);
  releases.push(() => {
    app.unmount();
    root.remove();
  });
  return root;
}

async function until(read: () => boolean, attempts = 30): Promise<void> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (read()) return;
    await nextTick();
  }
  throw new Error("the table did not reach the expected state");
}

async function wait(ms: number): Promise<void> {
  await new Promise((done) => setTimeout(done, ms));
  await nextTick();
}

function rowIds(): string[] {
  return [...document.querySelectorAll("[data-row-id]")].map(
    (row) => row.getAttribute("data-row-id") ?? ""
  );
}

describe("a host-drawn sort control", () => {
  it("sorts newest first, follows a header click and binds v-model", async () => {
    const adapter = memorySearch();
    let sort: ReturnType<typeof useSort> | undefined;
    mount(() => {
      const link = useTableLink<Invoice>();
      sort = useSort(link);
      const table: DataTableProps<Invoice> = {
        data: ROWS,
        columns: COLUMNS,
        rowKey: (row) => row.id,
        features: [urlState({ adapter: adapter }), link.feature],
      };
      return () => h(DataTable<Invoice>, table);
    });
    await until(() => sort?.ready === true);
    expect(sort?.options.map((option) => option.value)).toEqual([
      "date",
      "amount",
    ]);
    sort?.set("date", "desc");
    await until(() => rowIds().join() === "2,3,1");
    expect(new URLSearchParams(adapter.getSearch()).get("sort")).toBe(
      "date:desc"
    );
    expect(sort?.value).toBe("date");
    expect(sort?.direction).toBe("desc");

    const amount = [
      ...document.querySelectorAll<HTMLElement>(
        "[data-adapttable-part='sort-button']"
      ),
    ].find((button) => button.textContent?.includes("Amount"));
    amount?.click();
    await until(() => sort?.value === "amount");
    expect(sort?.direction).toBe("asc");

    // `v-model` writes the key and keeps the direction.
    sort!.value = "date";
    await until(() => rowIds().join() === "1,3,2");
    expect(sort?.direction).toBe("asc");
  });

  it("reads and changes in one handler what it has just set", async () => {
    let sort: ReturnType<typeof useSort> | undefined;
    mount(() => {
      const link = useTableLink<Invoice>();
      sort = useSort(link);
      return () =>
        h(DataTable<Invoice>, {
          data: ROWS,
          columns: COLUMNS,
          rowKey: (row) => row.id,
          features: [link.feature],
        });
    });
    await until(() => sort?.ready === true);
    sort!.value = "amount";
    expect(sort?.value).toBe("amount");
    sort!.toggleDirection();
    expect(sort?.direction).toBe("desc");
    await until(() => rowIds().join() === "1,3,2");
  });
});

describe("a host-drawn search box", () => {
  it("narrows after the debounce, writes q, follows an outside change and clears", async () => {
    const adapter = memorySearch();
    let search: ReturnType<typeof useSearch> | undefined;
    let link: ReturnType<typeof useTableLink<Invoice>> | undefined;
    mount(() => {
      link = useTableLink<Invoice>();
      search = useSearch(link, { debounceMs: 20 });
      const table: DataTableProps<Invoice> = {
        data: ROWS,
        columns: COLUMNS,
        rowKey: (row) => row.id,
        searchable: false,
        features: [urlState({ adapter: adapter }), link.feature],
      };
      return () => h(DataTable<Invoice>, table);
    });
    await until(() => search?.ready === true);
    expect(
      document.querySelector("[data-adapttable-part='search']")
    ).toBeNull();
    search!.value = "gra";
    expect(search?.value).toBe("gra");
    expect(rowIds()).toHaveLength(3);
    await wait(40);
    await until(() => rowIds().join() === "2");
    expect(adapter.getSearch()).toContain("q=gra");

    link?.current()?.query?.setSearch("lin");
    await until(() => search?.value === "lin");
    await until(() => rowIds().join() === "3");

    search?.set("ada");
    search?.clear();
    expect(search?.value).toBe("");
    await wait(40);
    await until(() => rowIds().length === 3);
    expect(adapter.getSearch()).not.toContain("q=");
  });
});
