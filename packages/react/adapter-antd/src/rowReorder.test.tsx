import {
  createEvent,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";
import { rowReorder } from "./row-reorder";

interface Task {
  id: string;
  title: string;
  team: string;
}

const ROWS: Task[] = [
  { id: "1", title: "Ship", team: "Core" },
  { id: "2", title: "Test", team: "Core" },
  { id: "3", title: "Docs", team: "Web" },
];
const COLS: ColumnDef<Task>[] = [
  { key: "title", header: "Title", accessor: (r) => r.title },
  { key: "team", header: "Team", accessor: (r) => r.team },
];

const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

function enable(onRowReorder?: (from: number, to: number, row: Task) => void) {
  return onRowReorder ? { features: [rowReorder(onRowReorder)] } : {};
}

describe("row reorder (antd)", () => {
  it("renders nothing until the feature is composed", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
      />
    );
    expect(part("row-reorder-handle")).toBeNull();
  });

  it("lifts on Space and commits on the second Space", () => {
    const onRowReorder = vi.fn();
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        {...enable(onRowReorder)}
      />
    );
    const grip = part("row-reorder-handle");
    expect(grip).not.toBeNull();
    fireEvent.keyDown(grip!, { key: " " });
    expect(grip).toHaveAttribute("aria-pressed", "true");
    fireEvent.keyDown(grip!, { key: "ArrowDown" });
    fireEvent.keyDown(grip!, { key: " " });
    expect(onRowReorder).toHaveBeenCalledExactlyOnceWith(0, 1, ROWS[0]);
  });

  it("prevents default on a neighbour's dragover after a pointer lift", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        {...enable(vi.fn())}
      />
    );
    const grip = part("row-reorder-handle");
    expect(grip).not.toBeNull();
    const store: Record<string, string> = {};
    const dataTransfer = {
      dropEffect: "none",
      effectAllowed: "all",
      setData: (type: string, value: string) => {
        store[type] = value;
      },
      getData: (type: string) => store[type] ?? "",
    };
    fireEvent.dragStart(grip!, { dataTransfer });
    const neighbour = document.querySelectorAll<HTMLElement>(
      '[data-adapttable-part="row"]'
    )[1];
    expect(neighbour).toBeTruthy();
    const over = createEvent.dragOver(neighbour!, { dataTransfer });
    fireEvent(neighbour!, over);
    expect(over.defaultPrevented).toBe(true);
    // Every cell draws the row's line, over any background antd gives it.
    expect(neighbour).toHaveAttribute("data-drop");
    for (const cell of neighbour!.children) {
      expect(getComputedStyle(cell).boxShadow).toContain("inset");
    }
  });

  it("moves a card with the up/down buttons", () => {
    const onRowReorder = vi.fn();
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        forceMobile
        {...enable(onRowReorder)}
      />
    );
    expect(part("row-reorder-handle")).toBeNull();
    fireEvent.click(part("row-reorder-down")!);
    expect(onRowReorder).toHaveBeenCalledExactlyOnceWith(0, 1, ROWS[0]);
  });

  it("confirms grouped moves and restores focus after cancel or confirm", async () => {
    const onGroupMove = vi.fn();
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        groupBy="team"
        features={[
          rowReorder<Task>(vi.fn(), {
            movePolicy: "confirm",
            onGroupMove,
          }),
        ]}
      />
    );
    const trigger = document.querySelectorAll<HTMLElement>(
      '[data-adapttable-part="row-move-menu-trigger"]'
    )[0]!;

    const selectWeb = async () => {
      fireEvent.click(trigger);
      const menu = await screen.findByRole("menu", { name: /move to group/i });
      fireEvent.click(within(menu).getByRole("menuitem", { name: "Web" }));
      return screen.findByRole("alertdialog", {
        name: "Confirm row move",
      });
    };

    let confirmation = await selectWeb();
    // A real pointer presses before it clicks, and the dialog's buttons stop
    // that press reaching the row beneath them.
    const cancel = within(confirmation).getByRole("button", { name: "Cancel" });
    fireEvent.pointerDown(cancel);
    fireEvent.click(cancel);
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(onGroupMove).not.toHaveBeenCalled();

    confirmation = await selectWeb();
    const move = within(confirmation).getByRole("button", { name: "Move" });
    fireEvent.pointerDown(move);
    fireEvent.click(move);
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(onGroupMove).toHaveBeenCalledTimes(1);
    expect(onGroupMove.mock.calls[0]?.[0]).toBe(ROWS[0]);
  });

  it("keeps rejected destinations visible with their reason", async () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        groupBy="team"
        features={[rowReorder<Task>(vi.fn())]}
      />
    );
    const trigger = document.querySelectorAll<HTMLElement>(
      '[data-adapttable-part="row-move-menu-trigger"]'
    )[0]!;
    fireEvent.click(trigger);
    const menu = await screen.findByRole("menu", { name: /move to group/i });
    const item = within(menu).getByRole("menuitem", { name: /Web/ });
    expect(item).toBeDisabled();
    expect(item).toHaveTextContent("Cross-boundary row moves are disabled");

    fireEvent.keyDown(menu, { key: "Escape" });
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("renders the destination menu on mobile cards", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        forceMobile
        groupBy="team"
        features={[
          rowReorder<Task>(vi.fn(), {
            movePolicy: "auto",
            onGroupMove: vi.fn(),
          }),
        ]}
      />
    );
    expect(part("row-reorder-handle")).toBeNull();
    expect(part("row-move-menu-trigger")).toBeInTheDocument();
  });

  it("lists the reorder column in the Columns menu", async () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        enableColumnMenu
        {...enable(vi.fn())}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Columns" }));
    expect(
      await screen.findByRole("button", { name: "Hide column: Reorder row" })
    ).toBeInTheDocument();
  });
});
