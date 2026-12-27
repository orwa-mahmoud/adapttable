import { expect, it } from "vitest";
import { effectScope, nextTick, ref } from "vue";

import { useFrontendData } from "../src/source/useFrontendData";
import { useServerData } from "../src/source/useServerData";
import { useTableData } from "../src/source/useTableData";

interface Row {
  id: string;
  team: string;
}

it("useFrontendData follows rows added to the host's own array", () => {
  const scope = effectScope();
  const data = ref<Row[]>([{ id: "a", team: "Core" }]);
  const source = scope.run(() =>
    useFrontendData<Row>({ data, urlSync: false })
  )!;

  data.value.push({ id: "b", team: "Kits" });
  expect(source.value.total).toBe(2);
  expect(source.value.rows.map((row) => row.id)).toEqual(["a", "b"]);
  scope.stop();
});

it("useTableData offers a filter the values of rows added to the host's array", () => {
  const scope = effectScope();
  const data = ref<Row[]>([{ id: "a", team: "Core" }]);
  const { source, runtime } = scope.run(() =>
    useTableData<Row>({
      data,
      columns: [{ key: "team", filter: { type: "select", options: "auto" } }],
      urlSync: false,
    })
  )!;

  data.value.push({ id: "b", team: "Kits" });
  expect(source.value.total).toBe(2);
  const options = runtime.value.defs[0]?.options;
  expect(options).toEqual([
    expect.objectContaining({ value: "Core" }),
    expect.objectContaining({ value: "Kits" }),
  ]);
  scope.stop();
});

it("useServerData shows a page the host wrote into its own array", async () => {
  const scope = effectScope();
  const rows = ref<Row[]>([]);
  const total = ref(0);
  const source = scope.run(() =>
    useServerData<Row>({ rows, total, urlSync: false, paginationMode: "paged" })
  )!;
  await nextTick();

  rows.value.push({ id: "a", team: "Core" });
  await nextTick();
  expect(source.value.rows.map((row) => row.id)).toEqual(["a"]);
  scope.stop();
});
