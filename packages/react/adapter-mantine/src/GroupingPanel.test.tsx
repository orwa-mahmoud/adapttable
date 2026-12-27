import {
  type GroupingPanelState,
  resolveLabels,
} from "@adapttable/react/adapter";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { GroupingPanel } from "./components/GroupingPanel";
import { renderMantine } from "./test-utils";

const columns = [
  { key: "team", header: "Team" },
  { key: "budget", header: "Budget" },
];

function panelState(
  overrides: Partial<GroupingPanelState> = {}
): GroupingPanelState {
  return {
    groupBy: ["team"],
    aggregateOverrides: {},
    canSetAggregates: true,
    announcement: "",
    headerDragProps: () => ({}),
    chipDragProps: () => ({ draggable: true }),
    chipKeyboardProps: (_key, label) => ({
      tabIndex: 0,
      role: "button",
      "aria-label": `Move ${label}`,
      onKeyDown: vi.fn(),
    }),
    dropProps: () => ({}),
    removeDropProps: () => ({}),
    add: vi.fn(),
    remove: vi.fn(),
    moveBy: vi.fn(),
    setAggregate: vi.fn(),
    aggregations: {
      items: [],
      candidates: [],
      atDefaults: true,
      hasDefaults: false,
    },
    setAggregateOperation: vi.fn(),
    addAggregate: vi.fn(),
    removeAggregate: vi.fn(),
    restoreAggregateDefaults: vi.fn(),
    ...overrides,
  };
}

describe("Mantine GroupingPanel", () => {
  it("uses accessible touch-sized controls to add and remove fields", () => {
    const state = panelState();
    renderMantine(
      <GroupingPanel
        state={state}
        columns={columns}
        labels={resolveLabels(undefined)}
        mobile={false}
      />
    );

    const handle = screen.getByRole("button", { name: "Move Team grouping" });
    const remove = screen.getByRole("button", {
      name: "Remove Team from grouping",
    });
    expect(handle.style.height).toContain("2.75rem");
    expect(handle.style.width).toContain("2.75rem");
    expect(remove.style.height).toContain("2.75rem");
    expect(remove.style.width).toContain("2.75rem");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    fireEvent.click(remove);
    expect(state.remove).toHaveBeenCalledWith("team");

    fireEvent.click(
      screen.getByRole("combobox", { name: "Add grouping column" })
    );
    fireEvent.click(screen.getByRole("option", { name: "Budget" }));
    expect(state.add).toHaveBeenCalledWith("budget");
  });

  it("edits aggregations and restores declared defaults", () => {
    const state = panelState({
      aggregations: {
        items: [
          {
            columnKey: "budget",
            operationId: "sum",
            editable: true,
            origin: "declared",
            operations: [
              { id: "sum", builtIn: true },
              { id: "avg", builtIn: true },
            ],
          },
        ],
        candidates: [
          {
            columnKey: "budget",
            active: true,
            operations: [
              { id: "sum", builtIn: true },
              { id: "avg", builtIn: true },
            ],
          },
          {
            columnKey: "team",
            active: false,
            operations: [{ id: "count", builtIn: true }],
          },
        ],
        atDefaults: false,
        hasDefaults: true,
      },
    });
    renderMantine(
      <GroupingPanel
        state={state}
        columns={columns}
        labels={resolveLabels(undefined)}
        mobile={false}
      />
    );

    const aggregate = screen.getByRole("combobox", {
      name: "Budget aggregation",
    });
    fireEvent.click(aggregate);
    fireEvent.click(screen.getByRole("option", { name: "Average" }));
    expect(state.setAggregateOperation).toHaveBeenCalledWith("budget", "avg");
    fireEvent.click(
      screen.getByRole("button", { name: "Remove Budget aggregation" })
    );
    expect(state.removeAggregate).toHaveBeenCalledWith("budget");

    fireEvent.click(
      screen.getByRole("combobox", { name: "Add aggregation column" })
    );
    fireEvent.click(screen.getByRole("option", { name: "Team" }));
    expect(state.addAggregate).toHaveBeenCalledWith("team");

    fireEvent.click(screen.getByRole("button", { name: "Restore defaults" }));
    expect(state.restoreAggregateDefaults).toHaveBeenCalled();
  });

  it("shows active insertion and drop-to-remove states", () => {
    const state = panelState({
      groupBy: ["team", "budget"],
      drag: {
        key: "budget",
        source: "chip",
        overIndex: 0,
        overRemove: true,
      },
      dropProps: () => ({ "data-drop-active": true }),
      removeDropProps: () => ({ "data-drop-active": true }),
    });
    renderMantine(
      <GroupingPanel
        state={state}
        columns={columns}
        labels={resolveLabels(undefined)}
        mobile={false}
      />
    );

    expect(
      document.querySelector(
        '[data-adapttable-part="grouping-drop-zone"][data-drop-active="true"]'
      )
    ).not.toBeNull();
    expect(
      screen.getByRole("region", { name: "Drop here to remove grouping" })
    ).toHaveAttribute("data-drop-active", "true");
  });

  it("fades the chip in the air, and fills the way out only under it", () => {
    const dragging = (overRemove: boolean) =>
      panelState({
        drag: { key: "team", source: "chip", overRemove },
        chipDragProps: () => ({
          draggable: true,
          "data-grouping-dragging": true,
        }),
      });
    const panel = (overRemove: boolean) => (
      <GroupingPanel
        state={dragging(overRemove)}
        columns={columns}
        labels={resolveLabels(undefined)}
        mobile={false}
      />
    );
    const { rerender } = renderMantine(panel(false));
    expect(
      document.querySelector('[data-adapttable-part="grouping-chip"]')
    ).toHaveStyle({ opacity: "0.5" });
    const remove = screen.getByRole("region", {
      name: "Drop here to remove grouping",
    });
    expect(remove.style.background).toBe("");
    rerender(panel(true));
    expect(remove.style.background).toBe("var(--mantine-color-red-light)");
  });
});
