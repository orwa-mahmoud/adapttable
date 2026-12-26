import type { ColumnDef } from "@adapttable/react";
import {
  defaultLabels,
  type GroupingPanelSlotProps,
  type GroupingPanelState,
} from "@adapttable/react/adapter";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { expectPressArea } from "../../react/test/kit/pressArea";
import { GroupingPanel } from "./components/GroupingPanel";
import { renderAntd } from "./test-utils";

interface Row {
  team: string;
  amount: number;
}

const columns: ColumnDef<Row>[] = [
  { key: "team", header: "Team", accessor: (row) => row.team },
  { key: "amount", header: "Amount", accessor: (row) => row.amount },
];

function panelState() {
  const remove = vi.fn();
  const moveBy = vi.fn();
  const state: GroupingPanelState = {
    groupBy: ["team"],
    aggregateOverrides: {},
    canSetAggregates: true,
    announcement: "",
    headerDragProps: () => ({ draggable: true }),
    chipDragProps: () => ({ draggable: true }),
    chipKeyboardProps: (key, label) => ({
      tabIndex: 0,
      role: "button",
      "aria-label": defaultLabels.moveGroupingColumn(label),
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === "ArrowRight") moveBy(key, 1);
      },
    }),
    dropProps: () => ({}),
    removeDropProps: () => ({ "data-drop-active": true }),
    add: vi.fn(),
    remove,
    moveBy,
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
  };
  return { state, remove, moveBy };
}

function props(
  state: GroupingPanelState,
  mobile = false
): GroupingPanelSlotProps<Row> {
  return { state, columns, labels: defaultLabels, mobile };
}

/** Open one of the panel's selects and pick an entry by its caption. */
function choose(name: string, option: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name }));
  const entries = screen.getAllByTitle(option);
  fireEvent.click(entries[entries.length - 1]!);
}

describe("GroupingPanel (antd)", () => {
  it("renders visible kit-owned drop targets and accessible chip controls", () => {
    const { state, remove, moveBy } = panelState();
    renderAntd(<GroupingPanel {...props(state)} />);

    expect(
      document.querySelector('[data-adapttable-part="grouping-panel"]')
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Row grouping" })
    ).toBeInTheDocument();
    expect(
      document.querySelectorAll('[data-adapttable-part="grouping-drop-zone"]')
    ).toHaveLength(2);
    expect(
      screen.getAllByRole("group", { name: "Drag columns here to group" })
    ).toHaveLength(2);

    const handle = screen.getByRole("button", {
      name: "Move Team grouping",
    });
    expect(handle).toHaveAttribute("draggable", "true");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(moveBy).toHaveBeenCalledWith("team", 1);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Remove Team from grouping",
      })
    );
    expect(remove).toHaveBeenCalledWith("team");
  });

  it("wraps for mobile and replaces drag targets with add/remove controls", () => {
    const { state } = panelState();
    renderAntd(<GroupingPanel {...props(state, true)} />);

    expect(document.querySelector('[data-mobile="true"]')).toBeInTheDocument();
    expect(
      document.querySelector('[data-adapttable-part="grouping-drop-zone"]')
    ).toBeNull();
    expect(
      screen.getByRole("combobox", { name: "Add grouping column" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Remove Team from grouping",
      })
    ).toHaveStyle({ minHeight: "44px" });

    choose("Add grouping column", "Amount");
    expect(state.add).toHaveBeenCalledWith("amount");
  });

  it("says who set a total the reader cannot change", () => {
    const { state } = panelState();
    state.aggregations = {
      items: [
        {
          columnKey: "amount",
          operationId: "sum",
          editable: false,
          origin: "declared",
          operations: [{ id: "sum", builtIn: true }],
        },
      ],
      candidates: [],
      atDefaults: true,
      hasDefaults: true,
    };
    renderAntd(<GroupingPanel {...props(state)} />);

    expect(screen.getByText("Set by the app")).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Amount aggregation" })
    ).toBeNull();
  });

  it("removes an aggregation from a 24 px press area", () => {
    const { state } = panelState();
    state.aggregations = {
      items: [
        {
          columnKey: "amount",
          operationId: "sum",
          editable: true,
          origin: "declared",
          operations: [{ id: "sum", builtIn: true }],
        },
      ],
      candidates: [],
      atDefaults: true,
      hasDefaults: true,
    };
    renderAntd(<GroupingPanel {...props(state, false)} />);
    expectPressArea(
      document.querySelector(
        '[data-adapttable-part="grouping-aggregation-remove"]'
      )
    );
  });

  it("removes an aggregation from a 44 px button on a phone", () => {
    const { state } = panelState();
    state.aggregations = {
      items: [
        {
          columnKey: "amount",
          operationId: "sum",
          editable: true,
          origin: "declared",
          operations: [{ id: "sum", builtIn: true }],
        },
      ],
      candidates: [],
      atDefaults: true,
      hasDefaults: true,
    };
    renderAntd(<GroupingPanel {...props(state, true)} />);
    expect(
      document.querySelector(
        '[data-adapttable-part="grouping-aggregation-remove"]'
      )
    ).toHaveStyle({ minWidth: "44px", minHeight: "44px" });
  });

  it("edits aggregations and restores declared defaults", () => {
    const { state } = panelState();
    state.aggregations = {
      items: [
        {
          columnKey: "amount",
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
          columnKey: "amount",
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
    };
    renderAntd(<GroupingPanel {...props(state)} />);

    expect(
      screen.getByRole("combobox", { name: "Amount aggregation" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Add aggregation column" })
    ).toBeInTheDocument();
    choose("Amount aggregation", "Average");
    expect(state.setAggregateOperation).toHaveBeenCalledWith("amount", "avg");
    choose("Add aggregation column", "Team");
    expect(state.addAggregate).toHaveBeenCalledWith("team");
    fireEvent.click(
      screen.getByRole("button", { name: "Remove Amount aggregation" })
    );
    expect(state.removeAggregate).toHaveBeenCalledWith("amount");
    fireEvent.click(screen.getByRole("button", { name: "Restore defaults" }));
    expect(state.restoreAggregateDefaults).toHaveBeenCalled();
  });

  it("shows a visible removal target during a chip drag", () => {
    const { state } = panelState();
    state.drag = { key: "team", source: "chip", overRemove: true };
    renderAntd(<GroupingPanel {...props(state)} />);

    const removeZone = document.querySelector(
      '[data-adapttable-part="grouping-remove-zone"]'
    );
    expect(removeZone).toBeVisible();
    expect(removeZone).toHaveAttribute("data-drop-active");
    expect(removeZone).toHaveTextContent("Drop here to remove grouping");
  });
});
