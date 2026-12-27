import { tintedSurface } from "@adapttable/react/adapter";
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

describe("row pinning (base-ui)", () => {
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

  it("renders a controlled top pin in the body", () => {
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
    expect(part("pinned-top")?.textContent).toContain("Ship");
    expect(part("pinned-bottom")?.textContent).toContain("Docs");
    expect(part("tbody")?.textContent).toContain("Test");
    expect(part("pinned-top")).toHaveAttribute("data-row-pin", "top");
    expect(part("pinned-bottom")).toHaveAttribute("data-row-pin", "bottom");
  });

  it("paints a pinned row's edge cells so scrolled rows cannot show through", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        pinnedRowIds={{ top: ["1"], bottom: [] }}
        onPinnedRowIdsChange={vi.fn()}
      />
    );
    const pinnedActions = part("pinned-top")!.querySelector<HTMLElement>(
      '[data-adapttable-part="actions-cell"]'
    )!;
    expect(pinnedActions.style.background).toBe(
      tintedSurface("var(--adapttable-surface, #ffffff)")
    );
    const scrollingActions = part("tbody")!.querySelector<HTMLElement>(
      'tr:not([data-row-pin]) [data-adapttable-part="actions-cell"]'
    )!;
    expect(scrollingActions.style.background).toBe("");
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
