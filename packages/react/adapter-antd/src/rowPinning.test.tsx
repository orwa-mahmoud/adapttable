import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";

interface Task {
  id: string;
  title: string;
}

const ROWS: Task[] = [
  { id: "1", title: "Ship" },
  { id: "2", title: "Test" },
  { id: "3", title: "Docs" },
];
const COLS: ColumnDef<Task>[] = [
  { key: "title", header: "Title", accessor: (r) => r.title },
];

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

describe("row pinning (antd)", () => {
  it("renders nothing until pinning is armed", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
      />
    );
    expect(screen.queryByRole("button", { name: "Pin to top" })).toBeNull();
    expect(part("pinned-top")).toBeNull();
  });

  it("pins a row to the top section and removes it from the scroll body", () => {
    const onPinnedRowIdsChange = vi.fn();
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        pinnedRowIds={{ top: [], bottom: [] }}
        onPinnedRowIdsChange={onPinnedRowIdsChange}
      />
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Pin to top" })[0]!);
    expect(onPinnedRowIdsChange).toHaveBeenCalledExactlyOnceWith({
      top: ["1"],
      bottom: [],
    });
  });

  it("renders a controlled top pin on the pinned row itself", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        pinnedRowIds={{ top: ["1"], bottom: ["3"] }}
        onPinnedRowIdsChange={vi.fn()}
      />
    );
    // antd owns a single tbody, so the section marker lives on the row.
    expect(part("pinned-top")?.textContent).toContain("Ship");
    expect(part("pinned-bottom")?.textContent).toContain("Docs");
    expect(part("pinned-top")).toHaveAttribute("data-row-pin", "top");
    expect(part("pinned-bottom")).toHaveAttribute("data-row-pin", "bottom");
  });

  it("keeps a pinned row in place beside rows that share a merged cell", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        getCellSpan={({ row }) => (row.id === "2" ? { rowSpan: 2 } : undefined)}
        pinnedRowIds={{ top: ["1"], bottom: [] }}
        onPinnedRowIdsChange={vi.fn()}
      />
    );
    expect(document.querySelector('td[rowspan="2"]')).not.toBeNull();
    expect(part("pinned-top")?.style.position).toBe("sticky");
  });

  it("leaves a pinned row at the floor in the flow when a merge from above reaches into it", () => {
    render(
      <DataTable
        data={ROWS}
        columns={[...COLS, { key: "id", header: "Id" }]}
        rowKey={(r) => r.id}
        urlSync={false}
        getCellSpan={({ row, column }) =>
          row.id === "2" && column.key === "title" ? { rowSpan: 2 } : undefined
        }
        pinnedRowIds={{ top: ["1"], bottom: ["3"] }}
        onPinnedRowIdsChange={vi.fn()}
      />
    );
    expect(document.querySelector('td[rowspan="2"]')).not.toBeNull();
    expect(part("pinned-bottom")).not.toBeNull();
    expect(part("pinned-bottom")?.style.position).not.toBe("sticky");
  });

  it.each([
    // Every element measures 47 px: what stands above the header, and it.
    ["the page scrolls", undefined, undefined, "94px"],
    ["the table scrolls in its own box", 420, undefined, "0px"],
    ["wide columns scroll sideways in a box", undefined, 900, "0px"],
  ])(
    "sticks a pinned row right below a sticky header when %s",
    (_name, maxHeight, width, top) => {
      const height = vi
        .spyOn(HTMLElement.prototype, "getBoundingClientRect")
        .mockReturnValue(new DOMRect(0, 0, 600, 47));
      render(
        <DataTable
          data={ROWS}
          columns={COLS.map((column) => ({ ...column, width }))}
          rowKey={(r) => r.id}
          urlSync={false}
          stickyHeader
          maxHeight={maxHeight}
          pinnedRowIds={{ top: ["1"], bottom: [] }}
          onPinnedRowIdsChange={vi.fn()}
        />
      );
      expect(part("pinned-top")?.style.top).toBe(top);
      height.mockRestore();
    }
  );

  it("paints every cell of a pinned row so scrolled rows cannot show through", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        pinnedRowIds={{ top: ["1"], bottom: ["3"] }}
        onPinnedRowIdsChange={vi.fn()}
      />
    );
    // jsdom resolves no var() colours, so this checks the rule and its reach.
    const rule = [...part("root")!.querySelectorAll("style")]
      .map((style) => style.textContent ?? "")
      .find((text) => text.includes("tr[data-row-pin] > td"));
    expect(rule).toContain("background:var(--ant-color-bg-container");
    const selector = rule!.slice(0, rule!.indexOf("{"));
    for (const name of ["pinned-top", "pinned-bottom"]) {
      const cells = [...part(name)!.querySelectorAll("td")];
      expect(cells.length).toBeGreaterThan(0);
      for (const cell of cells) expect(cell.matches(selector)).toBe(true);
    }
    const scrolling = part("tbody")!.querySelector(
      "tr.ant-table-row:not([data-row-pin]) td"
    )!;
    expect(scrolling.matches(selector)).toBe(false);
  });

  it("offers pin actions on cards with no sticky chrome", () => {
    const onPinnedRowIdsChange = vi.fn();
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        forceMobile
        onPinnedRowIdsChange={onPinnedRowIdsChange}
      />
    );
    expect(part("pinned-top")).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "Pin to top" })[0]!);
    expect(onPinnedRowIdsChange).toHaveBeenCalled();
  });
});
