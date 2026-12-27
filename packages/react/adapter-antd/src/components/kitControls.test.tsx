import {
  defaultFilterRegistry,
  type QueryFilterGroup,
} from "@adapttable/react/adapter";
import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  defaultLabels,
  type ExtraFilters,
  type FilterDef,
  type FilterValue,
} from "../index";
import { renderAntd } from "../test-utils";
import { FilterTreeBuilder } from "./FilterTreeBuilder";
import {
  FilterHeaderControl,
  FilterHeaderRow,
  FilterHeaderTrigger,
} from "./kitControls";

interface Row {
  name: string;
  team: string;
  tags: string[];
  core: boolean;
  age: number;
  hired: string;
}

const NAME_DEF: FilterDef<Row> = { key: "name", type: "text", label: "Name" };

const DEFS: FilterDef<Row>[] = [
  NAME_DEF,
  {
    key: "team",
    type: "select",
    label: "Team",
    options: [
      { value: "Core", label: "Core" },
      { value: "Web", label: "Web" },
    ],
  },
  {
    key: "tags",
    type: "multiSelect",
    label: "Tags",
    options: [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ],
  },
  { key: "core", type: "boolean", label: "Core" },
  { key: "age", type: "numberRange", label: "Age" },
  { key: "hired", type: "dateRange", label: "Hired" },
];

function openSelect(name: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name }));
}

function HeaderHarness({ extra: initial = {} }: { extra?: ExtraFilters }) {
  const [extra, setExtra] = useState<ExtraFilters>(initial);
  const source = {
    extra,
    setExtra: (key: string, value: FilterValue) =>
      setExtra((prev) => ({ ...prev, [key]: value })),
    setExtras: (patch: ExtraFilters) =>
      setExtra((prev) => ({ ...prev, ...patch })),
  };
  return (
    <table>
      <caption data-testid="extra">{JSON.stringify(extra)}</caption>
      <thead>
        <FilterHeaderRow
          columns={[
            { key: "name" },
            { key: "team" },
            { key: "tags" },
            { key: "core" },
            { key: "age" },
            { key: "hired" },
          ]}
          defs={DEFS}
          source={source}
          labels={defaultLabels}
        />
      </thead>
    </table>
  );
}

function TriggerHarness({ extra: initial = {} }: { extra?: ExtraFilters }) {
  const [extra, setExtra] = useState<ExtraFilters>(initial);
  return (
    <FilterHeaderTrigger
      def={NAME_DEF}
      source={{
        extra,
        setExtra: (key: string, value: FilterValue) =>
          setExtra((prev) => ({ ...prev, [key]: value })),
        setExtras: (patch: ExtraFilters) =>
          setExtra((prev) => ({ ...prev, ...patch })),
      }}
      labels={defaultLabels}
    />
  );
}

function TreeHarness({
  defs = DEFS,
  onTree,
}: {
  readonly defs?: typeof DEFS;
  readonly onTree?: (tree: QueryFilterGroup | undefined) => void;
}) {
  const [filterTree, setFilterTree] = useState<QueryFilterGroup | undefined>();
  return (
    <FilterTreeBuilder
      defs={defs}
      source={{
        filterTree,
        setFilterTree: (next) => {
          onTree?.(next);
          setFilterTree(next);
        },
      }}
      registry={defaultFilterRegistry}
    />
  );
}

describe("kit header filters (antd)", () => {
  it("writes every compact header widget", () => {
    renderAntd(<HeaderHarness />);
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Ada" },
    });
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
    openSelect("Team");
    fireEvent.click(screen.getByTitle("Core"));
    expect(screen.getByTestId("extra")).toHaveTextContent("Core");
    fireEvent.click(
      screen.getByRole("button", { name: `Tags: ${defaultLabels.boolAny}` })
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "A" }));
    expect(screen.getByRole("checkbox", { name: "A" })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "B" }));
    expect(
      screen.getByRole("button", {
        name: `Tags: ${defaultLabels.groupCount(2)}`,
      })
    ).toHaveTextContent("2");
    openSelect("Core");
    fireEvent.click(screen.getByTitle(defaultLabels.boolTrue));
    expect(screen.getByTestId("extra")).toHaveTextContent("true");
    fireEvent.change(screen.getByLabelText("Age"), {
      target: { value: "30" },
    });
    expect(screen.getByLabelText("Age")).toHaveValue(30);
    fireEvent.change(screen.getByLabelText("Hired"), {
      target: { value: "2024-01-01" },
    });
    expect(screen.getByLabelText("Hired")).toHaveValue("2024-01-01");
  });

  it("writes the upper bound of a between pair", () => {
    renderAntd(
      <HeaderHarness extra={{ ageOp: "between", ageMin: "10", ageMax: "40" }} />
    );
    expect(screen.getByLabelText("Age From")).toHaveValue(10);
    const upper = screen.getByLabelText("Age To");
    fireEvent.change(upper, { target: { value: "50" } });
    expect(upper).toHaveValue(50);
  });

  it("renders a lone header control", () => {
    function One() {
      const [extra, setExtra] = useState<ExtraFilters>({});
      return (
        <>
          <pre data-testid="extra">{JSON.stringify(extra)}</pre>
          <FilterHeaderControl
            def={DEFS[1]!}
            source={{
              extra,
              setExtra: (key, value) =>
                setExtra((prev) => ({ ...prev, [key]: value })),
              setExtras: (patch) => setExtra((prev) => ({ ...prev, ...patch })),
            }}
            labels={defaultLabels}
          />
        </>
      );
    }
    renderAntd(<One />);
    openSelect("Team");
    fireEvent.click(screen.getByTitle("Core"));
    expect(screen.getByTestId("extra")).toHaveTextContent("Core");
  });
});

describe("kit filter tree (antd)", () => {
  it("adds a condition and writes the value", () => {
    renderAntd(<TreeHarness />);
    fireEvent.click(screen.getByText("Advanced"));
    fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
    fireEvent.change(screen.getByLabelText("Value"), {
      target: { value: "Ada" },
    });
    expect(screen.getByLabelText("Value")).toHaveValue("Ada");
    const field = screen.getByRole("combobox", { name: "Field" });
    expect(field).toBeInTheDocument();
    expect(screen.getByTitle("Name")).toHaveTextContent("Name");
  });

  it("empties a number condition when its field is cleared", () => {
    const onTree = vi.fn();
    renderAntd(
      <TreeHarness
        defs={[{ key: "age", label: "Age", type: "numberRange" }]}
        onTree={onTree}
      />
    );
    fireEvent.click(screen.getByText("Advanced"));
    fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
    const value = screen.getByRole("spinbutton", { name: "Value" });
    fireEvent.change(value, { target: { value: "30" } });
    expect(value).toHaveValue("30");
    expect(JSON.stringify(onTree.mock.lastCall)).toContain("30");

    fireEvent.change(value, { target: { value: "" } });
    expect(value).toHaveValue("");
    expect(JSON.stringify(onTree.mock.lastCall)).not.toContain('"null"');
  });
});

/**
 * The funnel on a column header claims "this column is filtered". A funnel that
 * lights up for a value the user cleared is worse than no funnel at all, so the
 * emptiness rules are asserted one shape at a time rather than trusted.
 */
describe("kit header filter trigger (antd)", () => {
  const trigger = () =>
    document.querySelector('[data-adapttable-part="filter-header-trigger"]')!;

  it("stays quiet with no filter at all", () => {
    renderAntd(<TriggerHarness />);

    expect(trigger()).not.toHaveAttribute("data-active");
  });

  it.each([
    ["an empty string", ""],
    ["a null", null],
    ["an empty array", [] as string[]],
  ])("treats %s as no filter", (_name, value) => {
    renderAntd(<TriggerHarness extra={{ name: value as FilterValue }} />);

    expect(trigger()).not.toHaveAttribute("data-active");
  });

  it.each([
    ["a typed value", "Ada"],
    ["a non-empty array", ["a"] as string[]],
  ])("marks itself active for %s", (_name, value) => {
    renderAntd(<TriggerHarness extra={{ name: value as FilterValue }} />);

    expect(trigger()).toHaveAttribute("data-active");
  });

  it("opens the column's own filter field", () => {
    renderAntd(<TriggerHarness />);
    fireEvent.click(trigger());

    expect(
      document.querySelector('[data-adapttable-part="filter-header-cell"]')
    ).not.toBeNull();
  });

  it("opens a named dialog it says it controls", () => {
    renderAntd(<TriggerHarness />);
    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger());

    const panel = screen.getByRole("dialog", {
      name: trigger().getAttribute("aria-label")!,
    });
    expect(panel).toHaveAttribute("data-adapttable-part", "filter-header-cell");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("aria-controls", panel.id);
  });

  it("opens inside the fullscreen element while the table is fullscreen", () => {
    const stage = document.createElement("div");
    document.body.append(stage);
    Object.defineProperty(document, "fullscreenElement", {
      value: stage,
      configurable: true,
    });
    try {
      renderAntd(<TriggerHarness />);
      fireEvent.click(trigger());
      expect(
        stage.querySelector('[data-adapttable-part="filter-header-cell"]')
      ).not.toBeNull();
    } finally {
      Reflect.deleteProperty(document, "fullscreenElement");
      stage.remove();
    }
  });

  it("does not let the opening click reach a parent sort handler", () => {
    const onSort = vi.fn();
    renderAntd(
      <th onClick={onSort}>
        <TriggerHarness />
      </th>
    );
    fireEvent.click(trigger());

    expect(onSort).not.toHaveBeenCalled();
    expect(
      document.querySelector('[data-adapttable-part="filter-header-cell"]')
    ).not.toBeNull();
  });
});

describe("kit multi-select header widget (antd)", () => {
  const openTags = () => {
    renderAntd(<HeaderHarness extra={{ tags: ["a"] }} />);
    fireEvent.click(screen.getByRole("button", { name: "Tags: A" }));
  };

  it("shows which options are already chosen", () => {
    openTags();

    expect(screen.getByRole("checkbox", { name: "A" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "B" })).not.toBeChecked();
  });

  it("adds an option that was not selected", () => {
    openTags();
    fireEvent.click(screen.getByRole("checkbox", { name: "B" }));

    expect(screen.getByRole("checkbox", { name: "B" })).toBeChecked();
  });

  it("removes an option that was selected", () => {
    openTags();
    fireEvent.click(screen.getByRole("checkbox", { name: "A" }));

    expect(screen.getByRole("checkbox", { name: "A" })).not.toBeChecked();
  });
});
