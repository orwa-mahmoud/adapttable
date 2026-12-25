import {
  type FrontendEngineFactory,
  type TableCallbackRefresh,
} from "@adapttable/core";
import { INACTIVE_TIER_ROWS } from "@adapttable/core/binding";
import { createBasicTableEngine } from "@adapttable/core/engine";
import { describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  effectScope,
  h,
  isProxy,
  nextTick,
  shallowRef,
} from "vue";

import {
  useFrontendData,
  type UseFrontendDataOptions,
} from "./useFrontendData";

interface Row {
  id: string;
  name: string;
  score: number;
}
const rows: readonly Row[] = [
  { id: "a", name: "Ada", score: 3 },
  { id: "b", name: "Ben", score: 1 },
  { id: "c", name: "Cat", score: 2 },
];

describe("useFrontendData", () => {
  it("delegates filtering, sorting and pagination without proxying host rows", async () => {
    const scope = effectScope();
    const data = shallowRef(rows);
    const source = scope.run(() =>
      useFrontendData({
        data,
        urlSync: false,
        defaults: { limit: 2 },
        columns: [{ key: "score" }],
      })
    );
    if (!source) throw new Error("missing source");
    expect(source.value.rows).toEqual(rows.slice(0, 2));
    expect(source.value.rows[0]).toBe(rows[0]);
    expect(isProxy(source.value.rows[0])).toBe(false);
    const engine = source.value.tableEngine;
    const setSearch = source.value.setSearch;
    source.value.setSortLevels([{ key: "score", dir: "asc" }]);
    expect(source.value.rows.map((row) => row.score)).toEqual([1, 2]);
    source.value.setPage(2);
    expect(source.value.rows.map((row) => row.score)).toEqual([3]);
    setSearch("Ada");
    expect(source.value.total).toBe(1);
    expect(source.value.tableEngine).toBe(engine);
    expect(source.value.setSearch).toBe(setSearch);
    data.value = [{ id: "d", name: "Ada updated", score: 4 }];
    expect(source.value.rows).toEqual(data.value);
    await nextTick();
    scope.stop();
  });

  it("publishes the engine as an action returns, once, and only while live", async () => {
    let source: ReturnType<typeof useFrontendData<Row>> | undefined;
    const app = createApp({
      setup() {
        source = useFrontendData({
          data: rows,
          urlSync: false,
          columns: [{ key: "score" }],
        });
        return () => h("p", source?.value.total);
      },
    });
    app.mount(document.createElement("div"));
    await nextTick();
    const engine = source?.value.tableEngine;
    if (!engine) throw new Error("missing engine");
    const told = vi.fn();
    engine.subscribe("all", told);
    const ids = () => engine.rows("page").map((row) => row.id);

    source?.value.setSortLevels([{ key: "score", dir: "asc" }]);
    expect(ids()).toEqual(["b", "c", "a"]);
    expect(told).toHaveBeenCalledTimes(1);
    // The flush has nothing left to tell.
    await nextTick();
    expect(told).toHaveBeenCalledTimes(1);
    // An action that changes nothing tells nothing.
    source?.value.setSortLevels([{ key: "score", dir: "asc" }]);
    expect(told).toHaveBeenCalledTimes(1);

    app.unmount();
    source?.value.setSortLevels([{ key: "score", dir: "desc" }]);
    expect(told).toHaveBeenCalledTimes(1);
  });

  it("replaces columns, locale and semantic filter keys", () => {
    const scope = effectScope();
    let allowed = 2;
    const key = shallowRef(1);
    const columns = shallowRef([
      { key: "score", sortValue: (row: Row) => row.score },
    ]);
    const locale = shallowRef("en");
    const source = scope.run(() =>
      useFrontendData({
        data: rows,
        columns,
        locale,
        filterKey: key,
        urlSync: false,
        filterFn: (row) => row.score <= allowed,
        defaults: { sortLevels: [{ key: "score", dir: "asc" }] },
      })
    );
    expect(source?.value.rows.map((row) => row.score)).toEqual([1, 2]);
    allowed = 3;
    key.value = 2;
    expect(source?.value.total).toBe(3);
    // A sort value that reads differently re-sorts at once.
    columns.value = [{ key: "score", sortValue: (row: Row) => -row.score }];
    expect(source?.value.rows.map((row) => row.score)).toEqual([3, 2, 1]);
    // The same column rebuilt is not a new query.
    const sorted = source?.value.rows;
    columns.value = [{ key: "score", sortValue: (row: Row) => -row.score }];
    expect(source?.value.rows).toBe(sorted);
    locale.value = "ar";
    expect(source?.value.total).toBe(3);
    scope.stop();
  });

  it("re-sorts when a localized column's data path changes under the same key", () => {
    interface Localized {
      id: string;
      label: string;
      labelAr: string;
      labelAlt: string;
    }
    const scope = effectScope();
    const columns = shallowRef([{ key: "label", i18n: { ar: "labelAr" } }]);
    const source = scope.run(() =>
      useFrontendData<Localized>({
        data: [
          { id: "1", label: "a", labelAr: "ab", labelAlt: "ba" },
          { id: "2", label: "b", labelAr: "a", labelAlt: "z" },
        ],
        columns,
        locale: "ar",
        urlSync: false,
        defaults: { sortLevels: [{ key: "label", dir: "asc" }] },
      })
    );
    expect(source?.value.rows.map((row) => row.id)).toEqual(["2", "1"]);
    columns.value = [{ key: "label", i18n: { ar: "labelAlt" } }];
    expect(source?.value.rows.map((row) => row.id)).toEqual(["1", "2"]);
    scope.stop();
  });

  it("never calls a callback as a getter and stable actions use current callback", () => {
    const scope = effectScope();
    const first = vi.fn();
    const second = vi.fn();
    const options = shallowRef<UseFrontendDataOptions<Row>>({
      data: [],
      refetch: first,
      urlSync: false,
    });
    const source = scope.run(() => useFrontendData(options));
    expect(first).not.toHaveBeenCalled();
    const refetch = source?.value.refetch;
    options.value = { data: rows, refetch: second, urlSync: false };
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
    expect(source?.value.refetch).toBe(refetch);
    refetch?.();
    expect(second).toHaveBeenCalledTimes(1);
    scope.stop();
    refetch?.();
    source?.value.fetchNextPage();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("appends the next frontend window through stable actions", () => {
    const scope = effectScope();
    const source = scope.run(() =>
      useFrontendData({
        data: rows,
        urlSync: false,
        forceMobile: true,
        defaults: { limit: 2 },
      })
    );
    expect(source?.value.paginationMode).toBe("infinite");
    expect(source?.value.hasNextPage).toBe(true);
    source?.value.fetchNextPage();
    expect(source?.value.rows).toHaveLength(3);
    source?.value.fetchNextPage();
    expect(source?.value.page).toBe(2);
    scope.stop();
  });

  it("tracks ordinary queued parent props and releases mounted effects", async () => {
    const data = shallowRef(rows);
    const Child = defineComponent({
      props: { rows: { type: Array<Row>, required: true } },
      setup(props) {
        const source = useFrontendData(() => ({
          data: props.rows,
          urlSync: false,
        }));
        return () => h("p", source.value.rows.map((row) => row.name).join(","));
      },
    });
    const app = createApp({
      setup: () => () => h(Child, { rows: [...data.value] }),
    });
    const root = document.createElement("div");
    app.mount(root);
    expect(root.textContent).toBe("Ada,Ben,Cat");
    data.value = [{ id: "z", name: "Zoe", score: 8 }];
    await nextTick();
    expect(root.textContent).toBe("Zoe");
    app.unmount();
  });

  it("skips an equivalent options object and still refreshes a real change", () => {
    const scope = effectScope();
    let refreshes = 0;
    const columns = [{ key: "name" }];
    const tick = shallowRef(0);
    const filterKey = shallowRef("one");
    const data = shallowRef<readonly Row[]>(rows);
    const search = shallowRef<(row: Row) => string>((row) => row.name);
    const createEngine: FrontendEngineFactory<Row> = (options) => {
      const engine = createBasicTableEngine<Row>(options);
      const target = engine as unknown as {
        refreshCallbacks: (patch: TableCallbackRefresh<Row>) => void;
      };
      const refresh = target.refreshCallbacks.bind(engine);
      target.refreshCallbacks = (patch) => {
        refreshes += 1;
        refresh(patch);
      };
      return engine;
    };
    const source = scope.run(() =>
      useFrontendData(() => {
        const stamp = tick.value;
        return {
          data: stamp < 0 ? [] : data.value,
          columns,
          urlSync: false,
          getSearchText: search.value,
          filterKey: filterKey.value,
          createEngine,
        };
      })
    );
    const initial = refreshes;
    expect(initial).toBeGreaterThan(0);
    expect(source?.value.total).toBe(3);
    tick.value += 1;
    expect(refreshes).toBe(initial);
    search.value = (row) => row.id;
    expect(refreshes).toBe(initial + 1);
    filterKey.value = "two";
    expect(refreshes).toBe(initial + 2);
    data.value = INACTIVE_TIER_ROWS;
    expect(refreshes).toBe(initial + 3);
    expect(source?.value.total).toBe(0);
    tick.value += 1;
    expect(refreshes).toBe(initial + 3);
    scope.stop();
  });
});
