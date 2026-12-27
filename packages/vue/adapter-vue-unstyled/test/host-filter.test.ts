import { useFilter, useTableLink } from "@adapttable/vue/features";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import { DataTable, type DataTableProps } from "../src";
import { filters } from "../src/filters";
import { urlState } from "../src/url-state";

interface Invoice {
  id: string;
  status: string;
}

const ROWS: Invoice[] = [
  { id: "1", status: "unpaid" },
  { id: "2", status: "paid" },
];

const COLUMNS = [
  { key: "status", header: "Status", accessor: (row: Invoice) => row.status },
];

const STATUS = {
  key: "status",
  type: "select" as const,
  label: "Status",
  external: true,
  options: [
    { value: "unpaid", label: "Unpaid" },
    { value: "paid", label: "Paid" },
  ],
};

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
  vi.restoreAllMocks();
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

async function until(read: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (read()) return;
    await nextTick();
  }
  throw new Error("the table did not reach the expected state");
}

function rowIds(): string[] {
  return [...document.querySelectorAll("[data-row-id]")].map(
    (row) => row.getAttribute("data-row-id") ?? ""
  );
}

describe("a host-drawn filter", () => {
  it("adds to a choice twice in one handler", async () => {
    let status: ReturnType<typeof useFilter> | undefined;
    mount(() => {
      const link = useTableLink<Invoice>();
      status = useFilter(link, "status");
      return () =>
        h(DataTable<Invoice>, {
          data: ROWS,
          columns: COLUMNS,
          rowKey: (row) => row.id,
          features: [
            filters<Invoice>([{ ...STATUS, type: "multiSelect" }]),
            link.feature,
          ],
        });
    });
    await until(() => status?.ready === true);
    for (const choice of ["paid", "unpaid"]) {
      const chosen = status?.value;
      status!.value = [...(Array.isArray(chosen) ? chosen : []), choice];
    }
    expect(status?.value).toEqual(["paid", "unpaid"]);
    await nextTick();
    expect(rowIds()).toEqual(["1", "2"]);
  });

  it("narrows the rows, writes the URL and follows a removed chip", async () => {
    const adapter = memorySearch();
    mount(() => {
      const link = useTableLink<Invoice>();
      const status = useFilter(link, "status");
      const table: DataTableProps<Invoice> = {
        data: ROWS,
        columns: COLUMNS,
        rowKey: (row) => row.id,
        features: [
          urlState({ adapter: adapter }),
          filters([STATUS]),
          link.feature,
        ],
      };
      return () =>
        h("div", [
          h(
            "select",
            {
              "aria-label": "Status",
              value: status.value,
              onChange: (event: Event) => {
                status.value = (event.target as HTMLSelectElement).value;
              },
            },
            [
              h("option", { value: "" }, "Any"),
              ...status.options.map((option) =>
                h("option", { value: option.value }, option.label)
              ),
            ]
          ),
          h(DataTable<Invoice>, table),
        ]);
    });
    await until(() => rowIds().length === 2);
    document.querySelector("select")!.value = "unpaid";
    document.querySelector("select")!.dispatchEvent(new Event("change"));
    await until(() => rowIds().join() === "1");
    expect(adapter.getSearch()).toContain("f_status=unpaid");
    expect(
      document.querySelector("[data-adapttable-part='chips']")?.textContent
    ).toContain("Unpaid");
    document
      .querySelector<HTMLElement>("[data-adapttable-part='chip-remove']")
      ?.click();
    await until(() => rowIds().length === 2);
    expect(document.querySelector("select")!.value).toBe("");
  });

  it("loads async options once and sets the two ends of a range", async () => {
    let calls = 0;
    let resolveList = (_options: { value: string; label: string }[]): void => {
      throw new Error("the option loader has not started");
    };
    const pending = new Promise<{ value: string; label: string }[]>((done) => {
      resolveList = done;
    });
    const loadOptions = () => {
      calls += 1;
      return pending;
    };
    const adapter = memorySearch();
    let status: ReturnType<typeof useFilter> | undefined;
    let budget: ReturnType<typeof useFilter> | undefined;
    mount(() => {
      const link = useTableLink<Invoice>();
      status = useFilter(link, "status");
      budget = useFilter(link, "budget");
      const table: DataTableProps<Invoice> = {
        data: ROWS,
        columns: COLUMNS,
        rowKey: (row) => row.id,
        features: [
          urlState({ adapter: adapter }),
          filters([
            { ...STATUS, options: loadOptions },
            {
              key: "budget",
              type: "numberRange",
              label: "Budget",
              external: true,
            },
          ]),
          link.feature,
        ],
      };
      return () => h(DataTable<Invoice>, table);
    });
    await until(() => status?.ready === true);
    expect(status?.loadingOptions).toBe(true);
    expect(status?.options).toEqual([]);
    resolveList([{ value: "unpaid", label: "Unpaid" }]);
    await until(() => status?.loadingOptions === false);
    expect(status?.options.map((option) => option.value)).toEqual(["unpaid"]);
    expect(calls).toBe(1);

    budget?.range?.setStart(10);
    budget?.range?.setEnd(20);
    await until(() => adapter.getSearch().includes("f_budgetMax=20"));
    expect(adapter.getSearch()).toContain("f_budgetMin=10");
    budget?.range?.setStart(undefined);
    await until(() => !adapter.getSearch().includes("f_budgetMin="));
    expect(adapter.getSearch()).toContain("f_budgetMax=20");
  });

  it("warns before the table is composed and refuses a second table", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    mount(() => {
      const link = useTableLink<Invoice>();
      const status = useFilter(link, "status");
      return () => h("button", { onClick: () => status.set("unpaid") }, "set");
    });
    document.querySelector("button")!.click();
    expect(
      warn.mock.calls.some((call) =>
        String(call[0]).includes("has not mounted")
      )
    ).toBe(true);

    const errors: unknown[] = [];
    const root = document.createElement("div");
    document.body.append(root);
    const app = createApp(
      defineComponent({
        setup() {
          const link = useTableLink<Invoice>();
          const table: DataTableProps<Invoice> = {
            data: ROWS,
            columns: COLUMNS,
            rowKey: (row) => row.id,
            features: [link.feature],
          };
          return () =>
            h("div", [
              h(DataTable<Invoice>, table),
              h(DataTable<Invoice>, table),
            ]);
        },
      })
    );
    app.config.errorHandler = (error) => {
      errors.push(error);
    };
    app.mount(root);
    releases.push(() => {
      app.unmount();
      root.remove();
    });
    await nextTick();
    const detail = errors
      .map((error) =>
        error instanceof AggregateError
          ? [error.message, ...error.errors.map(String)].join(" | ")
          : String(error)
      )
      .join("\n");
    expect(
      `${document.querySelectorAll("[data-adapttable-part='root']").length} ${detail}`
    ).toContain("tableLink: this link is already composed into another table");
  });
});
