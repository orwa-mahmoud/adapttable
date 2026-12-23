import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  type DataTableShellResult,
  useDataTableShell,
} from "../useDataTableShell";
import { DataTableShellView } from "./chromeBodyGate";
import { grouping } from "./grouping";
import { FeatureProviders } from "./providers";
import { nestedTable, rowDetail } from "./row-detail";
import { applyTableFeatures, type TableFeature } from "./tableFeature";
import { tree } from "./tree";

/** What is open or closed at the start, and who holds it afterwards. */
interface Row {
  id: string;
  team: string;
  children?: Row[];
}
const ROWS: Row[] = [
  { id: "a", team: "Core", children: [{ id: "a1", team: "Core" }] },
  { id: "b", team: "Web", children: [{ id: "b1", team: "Web" }] },
];

function mount(feature: () => TableFeature<Row>) {
  let latest: DataTableShellResult<Row> | undefined;
  function Shell({ props }: { readonly props: object }) {
    return (
      <DataTableShellView<Row>
        shell={useDataTableShell(props as never, () => null)}
      >
        {(view) => {
          latest = view;
          return null;
        }}
      </DataTableShellView>
    );
  }
  function Table() {
    const props = applyTableFeatures({
      data: ROWS,
      columns: [{ key: "team", header: "Team" }],
      rowKey: (row: Row) => row.id,
      urlSync: false,
      forceMobile: false,
      features: [feature()],
    });
    return (
      <FeatureProviders props={props}>
        <Shell props={props} />
      </FeatureProviders>
    );
  }
  const { rerender } = render(<Table />);
  return {
    get table() {
      return latest!.tableProps;
    },
    redraw: () => {
      rerender(<Table />);
    },
  };
}

const DETAILS = [
  {
    name: "rowDetail",
    detail: (options: Parameters<typeof rowDetail<Row>>[1]) =>
      rowDetail<Row>((row) => row.id, options),
  },
  {
    name: "nestedTable",
    detail: (options: Parameters<typeof nestedTable<Row>>[1]) =>
      nestedTable<Row>(
        (row) => ({ label: row.id, table: () => null }),
        options
      ),
  },
];

describe.each(DETAILS)("the open rows of $name", ({ detail }) => {
  it("belong to the app that holds them", () => {
    let expandedRowIds: readonly string[] = ["a"];
    const onExpandedRowIdsChange = vi.fn();
    const view = mount(() =>
      detail({ expandedRowIds, onExpandedRowIdsChange })
    );
    expect(view.table.expansion?.isExpanded("a")).toBe(true);

    act(() => view.table.expansion?.toggle("b"));
    expect(onExpandedRowIdsChange).toHaveBeenLastCalledWith(["a", "b"]);
    expect(view.table.expansion?.isExpanded("b")).toBe(false);

    expandedRowIds = ["b"];
    view.redraw();
    expect([...(view.table.expansion?.expandedIds ?? [])]).toEqual(["b"]);
  });

  it("are reported when the table holds them", () => {
    const onExpandedRowIdsChange = vi.fn();
    const view = mount(() =>
      detail({ defaultExpandedRowIds: ["a"], onExpandedRowIdsChange })
    );
    act(() => view.table.expansion?.toggle("b"));
    expect(onExpandedRowIdsChange).toHaveBeenLastCalledWith(["a", "b"]);
    expect(view.table.expansion?.isExpanded("b")).toBe(true);
  });
});

describe("what a table opens with", () => {
  it("a tree's branches, which a reader can close", () => {
    const view = mount(() =>
      tree<Row>({
        getChildren: (row) => row.children,
        defaultExpandedIds: ["a"],
      })
    );
    const ids = () => view.table.tree?.entries.map((entry) => entry.key);
    expect(ids()).toEqual(["a", "a1", "b"]);
    act(() => view.table.tree?.expansion.toggle("a"));
    expect(ids()).toEqual(["a", "b"]);
  });

  it("closed groups, which a reader can open", () => {
    const view = mount(() =>
      grouping<Row>("team", {
        defaultCollapsedGroupIds: [],
      })
    );
    const groups = () =>
      view.table.grouping?.entries.filter((entry) => entry.kind === "group") ??
      [];
    expect(groups()).toHaveLength(2);
    const [first] = groups();
    const ids = [first!.key];
    const closed = mount(() =>
      grouping<Row>("team", { defaultCollapsedGroupIds: ids })
    );
    expect(closed.table.grouping?.collapsed.isCollapsed(ids[0]!)).toBe(true);
    act(() => closed.table.grouping?.collapsed.toggle(ids[0]!));
    expect(closed.table.grouping?.collapsed.isCollapsed(ids[0]!)).toBe(false);
  });
});
