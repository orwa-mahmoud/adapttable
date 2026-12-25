import { createMemoryAdapter, type UrlStateAdapter } from "@adapttable/core";
import { slotRender } from "@adapttable/core/binding";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, shallowRef } from "vue";

import { densityChooser } from "../src/features/density";
import { savedViews } from "../src/features/savedViews";
import {
  type ComposedFeature,
  extendFeature,
} from "../src/features/tableFeature";
import { urlState } from "../src/features/urlState";
import { useDataTableShell } from "../src/useDataTableShell";
import {
  DENSITY_CONTROL,
  SAVED_VIEWS_CONTROL,
} from "../src/viewControls/contracts";

interface Row {
  id: string;
  team: string;
}
type Features = readonly ComposedFeature<Row>[];
type Shell = ReturnType<typeof useDataTableShell<Row>>;

const DATA: readonly Row[] = ["ada", "bob", "cam", "abe"].map((id) => ({
  id,
  team: "core",
}));
const density = extendFeature(densityChooser(), [
  slotRender(DENSITY_CONTROL, () => null),
]);
const views = extendFeature(
  savedViews({ storage: null, storageKey: "people" }),
  [slotRender(SAVED_VIEWS_CONTROL, () => null)]
);
const stops: (() => void)[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  window.history.replaceState(null, "", "/");
});
afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

/** Let Vue draw and a debounced address write land. */
async function settle(): Promise<void> {
  await nextTick();
  vi.advanceTimersByTime(1000);
  await nextTick();
}

async function mount(first: Features) {
  const features = shallowRef<Features>(first);
  let shell: Shell | undefined;
  const app = createApp(
    defineComponent({
      setup() {
        shell = useDataTableShell<Row>(() => ({
          data: DATA,
          columns: [{ key: "id", sortable: true }],
          rowKey: (row) => row.id,
          paginationMode: "paged",
          features: features.value,
        }));
        const { table } = shell;
        return () => h("p", String(table.rows.value.length));
      },
    })
  );
  app.mount(document.createElement("div"));
  stops.push(() => app.unmount());
  if (!shell) throw new Error("The table did not mount");
  await settle();
  const made = shell;
  return {
    shell: made,
    source: () => made.source.value,
    async compose(next: Features) {
      features.value = next;
      await settle();
    },
  };
}
const params = (adapter: UrlStateAdapter) =>
  Object.fromEntries(new URLSearchParams(adapter.getSearch()));

it("keeps the view in memory without the feature", async () => {
  window.history.replaceState(null, "", "/?q=bob");
  const { source } = await mount([]);
  expect(source().search).toBe("");
  source().setSearch("a");
  source().setSortLevels([{ key: "id", dir: "desc" }]);
  await settle();
  expect(source().rows.map((row) => row.id)).toEqual(["cam", "ada", "abe"]);
  expect(window.location.search).toBe("?q=bob");
});

it("reads and writes the browser's address with the feature", async () => {
  window.history.replaceState(null, "", "/?q=bob&mine=1");
  const { source } = await mount([urlState()]);
  expect(source().rows.map((row) => row.id)).toEqual(["bob"]);
  source().setSearch("cam");
  await settle();
  const search = new URLSearchParams(window.location.search);
  expect(search.get("q")).toBe("cam");
  expect(search.get("mine")).toBe("1");
});

it("keeps two tables apart by key, and follows a key that is a ref", async () => {
  const adapter = createMemoryAdapter("left.q=ada&right.q=bob");
  const key = shallowRef("left");
  const { source } = await mount([urlState({ key, adapter })]);
  expect(source().search).toBe("ada");
  key.value = "right";
  await settle();
  expect(source().search).toBe("bob");
  expect(params(adapter)).toEqual({ "left.q": "ada", "right.q": "bob" });
});

it("carries the view into an address that says nothing yet, under its key only", async () => {
  const adapter = createMemoryAdapter("page=9");
  const table = await mount([]);
  table.source().setSearch("a");
  table.source().setSortLevels([{ key: "id", dir: "desc" }]);
  await settle();
  await table.compose([urlState({ key: "people", adapter })]);
  expect(table.source().search).toBe("a");
  expect(table.source().rows.map((row) => row.id)).toEqual([
    "cam",
    "ada",
    "abe",
  ]);
  expect(params(adapter)).toMatchObject({
    page: "9",
    "people.q": "a",
    "people.sort": "id:desc",
  });
  expect(params(adapter)).not.toHaveProperty("q");
  // Taken away again, the reader still sees the same rows.
  table.source().setSearch("ad");
  await settle();
  await table.compose([]);
  expect(table.source().search).toBe("ad");
  expect(table.source().sortLevels).toEqual([{ key: "id", dir: "desc" }]);
});

it("lets an address that already holds a view win", async () => {
  const adapter = createMemoryAdapter("q=bob");
  const table = await mount([]);
  table.source().setSearch("ada");
  await settle();
  await table.compose([urlState({ adapter })]);
  expect(table.source().search).toBe("bob");
});

it("saves and applies a whole view in memory, and leaves the address alone", async () => {
  const table = await mount([views, density]);
  const { shell, source } = table;
  source().setSearch("a");
  shell.setDensity("compact");
  await settle();
  const saved = shell.savedViews.value;
  if (!saved) throw new Error("No saved views");
  saved.save("Mine");
  source().setSearch("");
  shell.setDensity("comfortable");
  await settle();
  expect(saved.views.value.map((view) => view.name)).toEqual(["Mine"]);
  saved.apply("Mine");
  await settle();
  expect(source().search).toBe("a");
  expect(shell.density.value).toBe("compact");
  expect(window.location.search).toBe("");
});
