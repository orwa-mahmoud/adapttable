import {
  FILTER_HEADER,
  resetDevWarnings,
  slotRender,
  STATUS_BAR,
} from "@adapttable/core/binding";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createApp, effectScope, h, nextTick } from "vue";

import { useServerData } from "../src";
import { cards } from "../src/features/cards";
import { grouping } from "../src/features/grouping";
import { feature } from "../src/features/hostFeature";
import { createAdapterSearchFeature } from "../src/features/search";
import { extendFeature } from "../src/features/tableFeature";
import { headerFilters } from "../src/header-filters";
import { statusBar } from "../src/navigation/features";
import type { DataTableProps } from "../src/tableAdapterContracts";
import { surfaceTable } from "./fixtures/surfaceTable";

interface Row {
  id: string;
}

const PROPS: DataTableProps<Row> = {
  data: [{ id: "a" }, { id: "b" }],
  columns: [{ key: "id" }],
  rowKey: (row) => row.id,
};
const cleanup: (() => void)[] = [];
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetDevWarnings();
  warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup.splice(0).forEach((run) => run());
  vi.restoreAllMocks();
});

async function mount(
  props: Partial<DataTableProps<Row>>,
  attrs: Readonly<Record<string, unknown>> = {}
) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(
    surfaceTable<Row>(() => ({ ...PROPS, ...props })),
    attrs
  );
  app.mount(root);
  cleanup.push(() => {
    app.unmount();
    root.remove();
  });
  await nextTick();
  const said = warn.mock.calls.map((call: unknown[]) => call.join(" "));
  return { root, said: said.join("\n") };
}

it("keeps the rows in the table on a phone and names cards()", async () => {
  const { root, said } = await mount({ forceMobile: true });
  expect(root.querySelector("table")).not.toBeNull();
  expect(root.querySelector('[data-adapttable-part="cards"]')).toBeNull();
  expect(said).toContain("forceMobile");
  expect(said).toContain("cards()");
  expect(said).toContain("/cards");
});

it("draws the cards and says nothing with cards()", async () => {
  const { root, said } = await mount({
    forceMobile: true,
    features: [cards()],
  });
  expect(root.querySelector('[data-adapttable-part="cards"]')).not.toBeNull();
  expect(said).not.toContain("cards()");
});

it("draws no search field, searches from the first draw and names search()", async () => {
  const { root, said } = await mount({
    defaults: { search: "b" },
    searchDebounceMs: 50,
  });
  expect(root.querySelector('[data-adapttable-part="search"]')).toBeNull();
  const rows = [...root.querySelectorAll<HTMLElement>("[data-row-id]")];
  expect(rows.map((row) => row.dataset.rowId)).toEqual(["b"]);
  expect(said).toContain("searchDebounceMs");
  expect(said).toContain("defaults.search");
  expect(said).toContain("search()");
  expect(said).toContain("/search");
});

it("draws the search field and says nothing with search()", async () => {
  const search = createAdapterSearchFeature(({ attrs }) => h("input", attrs));
  const { root, said } = await mount({
    defaults: { search: "b" },
    searchDebounceMs: 50,
    features: [search()],
  });
  const field = root.querySelector<HTMLInputElement>(
    'input[data-adapttable-part="search"]'
  );
  expect(field?.value).toBe("b");
  expect(said).not.toContain("search()");
});

it("draws the rows ungrouped and names grouping() for a source that asks for groups", async () => {
  const { root, said } = await mount({ defaults: { groupBy: ["id"] } });
  expect(root.querySelectorAll("tr[data-row-id]")).toHaveLength(2);
  expect(said).toContain("source.groupBy");
  expect(said).toContain("grouping()");
  expect(said).toContain("/grouping");
});

it("says nothing of a source that asks for groups with grouping()", async () => {
  const { said } = await mount({
    defaults: { groupBy: ["id"] },
    features: [grouping("id")],
  });
  expect(said).not.toContain("grouping()");
});

it("names selection() for selected ids passed as a prop", async () => {
  const { said } = await mount({}, { "selected-ids": ["a"] });
  expect(said).toContain("`selectedIds`");
  expect(said).toContain("`selection()`");
  expect(said).toContain("`/selection`");
});

it("names bulkActions() for bulk actions passed as a prop", async () => {
  const actions = [{ key: "archive", label: "Archive", onClick: vi.fn() }];
  const { said } = await mount({}, { bulkActions: actions });
  expect(said).toContain("`bulkActions()`");
  expect(said).toContain("`/bulk-actions`");
  expect(said).not.toContain("`selection()`");
});

it("names rowActions() for row actions passed as a prop", async () => {
  const actions = [{ key: "open", label: "Open", onClick: vi.fn() }];
  const { said } = await mount({}, { "row-actions": actions });
  expect(said).toContain("`rowActions()`");
  expect(said).toContain("`/row-actions`");
});

it("names bulkActions() for the actions of a feature() patch", async () => {
  const bulkActions = [{ key: "archive", label: "Archive", onClick: vi.fn() }];
  const { said } = await mount({
    features: [feature<Row>("mine", { bulkActions })],
  });
  expect(said).toContain("`/bulk-actions`");
});

it("names filters() for a column's filter no feature applies", async () => {
  const { said } = await mount({ columns: [{ key: "id", filter: "text" }] });
  expect(said).toContain("`filter`");
  expect(said).toContain("filters()");
  expect(said).toContain("/filters");
});

it("says nothing of a column's filter with headerFilters()", async () => {
  const { said } = await mount({
    columns: [{ key: "id", filter: "text" }],
    features: [
      extendFeature(headerFilters(), [slotRender(FILTER_HEADER, () => null)]),
    ],
  });
  expect(said).not.toContain("filters()");
});

it("names statusBar() for a status strip with no figures", async () => {
  const draw = vi.fn(() => null);
  const renders = [slotRender(STATUS_BAR, draw)];
  const alone = await mount({ features: [{ id: "strip", renders }] });
  expect(draw).not.toHaveBeenCalled();
  expect(alone.said).toContain("statusBar()");
  warn.mockClear();
  resetDevWarnings();
  const whole = await mount({
    features: [extendFeature(statusBar(), renders)],
  });
  expect(draw).toHaveBeenCalledWith(
    expect.objectContaining({ enabled: true, shown: 2, total: 2 })
  );
  expect(whole.said).not.toContain("statusBar()");
});

it("says nothing of a filter that only types an aggregated column", async () => {
  const { said } = await mount({
    columns: [{ key: "id", filter: { type: "number" }, aggregatable: true }],
  });
  expect(said).not.toContain("filters()");
});

it("names urlState() for an address option left on the table", async () => {
  const props: Record<string, unknown> = { ...PROPS, "url-key": "left" };
  const Table = surfaceTable<Row>(() => PROPS);
  const app = createApp({ render: () => h(Table, props) });
  const root = document.createElement("div");
  app.mount(root);
  cleanup.push(() => app.unmount());
  await nextTick();
  const said = warn.mock.calls.flat().join("\n");
  expect(said).toContain("urlKey");
  expect(said).toContain("urlState()");
  expect(said).toContain("/url-state");
});

it("says where the defaults of a table with a source of its own go", async () => {
  const scope = effectScope();
  cleanup.push(() => scope.stop());
  const serve = (defaults?: { readonly limit: number }) =>
    scope.run(() =>
      useServerData<Row>({
        rows: [{ id: "a" }],
        total: 1,
        urlSync: false,
        defaults,
      })
    )!.value;
  const { root, said } = await mount({
    data: undefined,
    source: serve(),
    defaults: { limit: 50 },
  });
  expect(root.querySelectorAll("tr[data-row-id]")).toHaveLength(1);
  expect(said).toContain("defaults.limit");
  expect(said).toContain("useServerData({ defaults })");

  warn.mockClear();
  resetDevWarnings();
  const { said: given } = await mount({
    data: undefined,
    source: serve({ limit: 50 }),
  });
  expect(given).not.toContain("defaults");
});
