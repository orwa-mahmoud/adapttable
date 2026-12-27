/**
 * A saved link with a filter tree and aggregation choices, opened by a table
 * with and without the features that use them.
 *
 * `<DataTable>` reads its own rows through `useTableDataLean`. The link's
 * tree and aggregation choices are part of the view whatever is composed:
 * a table without `filters()` holds the tree and shows every row, because
 * nothing evaluates it, and keeps both parameters in the address through
 * its own changes. With the filter engine the same link narrows the rows.
 */
import {
  type QueryFilterGroup,
  serializeFilterTree,
  type TableSource,
} from "@adapttable/core";
import { FILTER_ENGINE_IMPL } from "@adapttable/core/binding";
import { act, renderHook } from "@testing-library/react";
import { Fragment, type ReactNode } from "react";
import { describe, expect, it } from "vitest";

import type { ColumnDef } from "../columnDef";
import { FILTER_ENGINE } from "../features/filterEngineKey";
import { FeatureStateScope } from "../features/providers";
import { QueryStringScope } from "../features/queryStringView";
import { createMemoryAdapter } from "../url/adapter";
import { useFrontendData } from "./useFrontendData";
import { useTableDataLean } from "./useTableDataLean";

interface Row {
  id: string;
  name: string;
  status: string;
}
const ROWS: Row[] = [
  { id: "1", name: "Alice", status: "Active" },
  { id: "2", name: "Bob", status: "Paused" },
  { id: "3", name: "Cleo", status: "Active" },
];
const columns: ColumnDef<Row>[] = [
  { key: "name", sortable: true },
  { key: "status", filter: { type: "text" } },
];
const TREE: QueryFilterGroup = {
  combinator: "and",
  conditions: [{ key: "status", op: "eq", value: "Active" }],
};
const LINK = new URLSearchParams({
  sortBy: "name",
  sortDir: "desc",
  groupAgg: "budget:sum",
  ft: serializeFilterTree(TREE) ?? "",
}).toString();

const param = (search: string, name: string) =>
  new URLSearchParams(search).get(name);

const withFilters = ({ children }: { children: ReactNode }) => (
  <FeatureStateScope stateKey={FILTER_ENGINE} value={FILTER_ENGINE_IMPL}>
    {children}
  </FeatureStateScope>
);

function open(wrapper?: (props: { children: ReactNode }) => ReactNode) {
  const adapter = createMemoryAdapter(LINK);
  const Filters = wrapper ?? Fragment;
  const hook = renderHook(
    () => useTableDataLean<Row>({ data: ROWS, columns }).source,
    {
      wrapper: ({ children }) => (
        <QueryStringScope given={adapter} viewKey={undefined}>
          <Filters>{children}</Filters>
        </QueryStringScope>
      ),
    }
  );
  return { adapter, source: (): TableSource<Row> => hook.result.current };
}

const names = (source: TableSource<Row>) => source.rows.map((row) => row.name);

describe("a saved link opened by the kit table's own data route", () => {
  it("opens the same view state with and without the filters feature", () => {
    const plain = open().source();
    const filtered = open(withFilters).source();
    for (const source of [plain, filtered]) {
      expect(source.sortLevels).toEqual([{ key: "name", dir: "desc" }]);
      expect(source.filterTree).toEqual(TREE);
      expect(source.groupAggregateOverrides).toEqual({ budget: "sum" });
    }
  });

  it("shows every row without the filters feature and the tree's rows with it", () => {
    expect(names(open().source())).toEqual(["Cleo", "Bob", "Alice"]);
    expect(names(open(withFilters).source())).toEqual(["Cleo", "Alice"]);
  });

  it("keeps the tree and the aggregation choices in the address through its own changes", () => {
    const { adapter, source } = open();
    act(() => {
      source().setSortLevels([{ key: "name", dir: "asc" }]);
      source().setSearch("b");
    });
    expect(names(source())).toEqual(["Bob"]);
    expect(param(adapter.getSearch(), "ft")).toBe(serializeFilterTree(TREE));
    expect(param(adapter.getSearch(), "groupAgg")).toBe("budget:sum");
    expect(source().filterTree).toEqual(TREE);
  });

  it("takes both out of the address on clear all", () => {
    const { adapter, source } = open();
    act(() => {
      source().clearAll();
    });
    expect(param(adapter.getSearch(), "ft")).toBeNull();
    expect(param(adapter.getSearch(), "groupAgg")).toBeNull();
  });
});

describe("the same link opened by a host's own frontend source", () => {
  it("hands the tree to the host's filterTreeFn without the filters feature", () => {
    const adapter = createMemoryAdapter(LINK);
    const seen: QueryFilterGroup[] = [];
    const { result } = renderHook(() =>
      useFrontendData<Row>({
        data: ROWS,
        columns,
        urlAdapter: adapter,
        filterTreeFn: (row, tree) => {
          seen.push(tree);
          return row.status === "Active";
        },
      })
    );
    expect(result.current.filterTree).toEqual(TREE);
    expect(seen[0]).toEqual(TREE);
    expect(names(result.current)).toEqual(["Cleo", "Alice"]);
  });
});
