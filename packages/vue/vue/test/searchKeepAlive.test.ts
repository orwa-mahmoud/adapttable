import { afterEach, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  KeepAlive,
  nextTick,
  shallowRef,
} from "vue";

import { useLocalFrontendData } from "../src/source/useLocalFrontendData";
import { useDataTableBase } from "../src/useDataTable";

interface Row {
  id: string;
  name: string;
}
const ROWS: Row[] = [
  { id: "a", name: "Ada" },
  { id: "b", name: "Bea" },
];
const columns = [{ key: "name" }];
const rowKey = (row: Row) => row.id;

afterEach(() => {
  vi.useRealTimers();
});

function mountPage() {
  const shown = shallowRef(true);
  const page = shallowRef<ReturnType<typeof useDataTableBase<Row>>>();
  const Page = defineComponent({
    setup() {
      const source = useLocalFrontendData<Row>({ data: ROWS, columns });
      const table = useDataTableBase<Row>({ source, columns, rowKey });
      page.value = table;
      return () =>
        h(
          "output",
          `${table.searchValue.value}:${table.rows.value.map(rowKey).join()}`
        );
    },
  });
  const root = document.createElement("div");
  const app = createApp({
    render: () => h(KeepAlive, null, () => (shown.value ? h(Page) : null)),
  });
  app.mount(root);
  return { root, shown, page, app };
}

it("filters by a term typed just before the page was put away", async () => {
  vi.useFakeTimers();
  const { root, shown, page, app } = mountPage();
  await nextTick();
  page.value?.setSearchValue("Bea");
  shown.value = false;
  await nextTick();
  vi.runAllTimers();
  expect(page.value?.search.value).toBe("");

  shown.value = true;
  await nextTick();
  await nextTick();
  expect(root.textContent).toBe("Bea:b");
  app.unmount();
});

it("shows a search changed while the page was away, not the term it owed", async () => {
  vi.useFakeTimers();
  const { root, shown, page, app } = mountPage();
  await nextTick();
  page.value?.setSearchValue("Bea");
  shown.value = false;
  await nextTick();
  page.value?.source.value.setSearch("Ada");

  shown.value = true;
  await nextTick();
  await nextTick();
  expect(root.textContent).toBe("Ada:a");
  app.unmount();
});
