import {
  defaultFilterRegistry,
  type QueryFilterGroup,
} from "@adapttable/react/adapter";
import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import {
  defaultLabels,
  type ExtraFilters,
  type FilterDef,
  type FilterValue,
} from "../index";
import { renderChakra } from "../test-utils";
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

function TreeHarness() {
  const [filterTree, setFilterTree] = useState<QueryFilterGroup | undefined>();
  return (
    <FilterTreeBuilder
      defs={DEFS}
      source={{ filterTree, setFilterTree }}
      registry={defaultFilterRegistry}
    />
  );
}

describe("kit header filters (chakra)", () => {
  it("writes every compact header widget", async () => {
    renderChakra(<HeaderHarness />);
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Ada" },
    });
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
    fireEvent.change(screen.getByLabelText("Team"), {
      target: { value: "Web" },
    });
    expect(screen.getByLabelText("Team")).toHaveValue("Web");
    fireEvent.click(
      screen.getByRole("button", { name: `Tags: ${defaultLabels.boolAny}` })
    );
    fireEvent.click(await screen.findByRole("checkbox", { name: "A" }));
    expect(screen.getByRole("checkbox", { name: "A" })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "B" }));
    expect(
      screen.getByRole("button", {
        name: `Tags: ${defaultLabels.groupCount(2)}`,
      })
    ).toHaveTextContent("2");
    fireEvent.change(screen.getByLabelText("Core"), {
      target: { value: "true" },
    });
    expect(screen.getByLabelText("Core")).toHaveValue("true");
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
    renderChakra(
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
      );
    }
    renderChakra(<One />);
    fireEvent.change(screen.getByLabelText("Team"), {
      target: { value: "Core" },
    });
    expect(screen.getByLabelText("Team")).toHaveValue("Core");
  });
});

describe("kit filter tree (chakra)", () => {
  it("adds a condition and writes the value", () => {
    renderChakra(<TreeHarness />);
    fireEvent.click(screen.getByText("Advanced"));
    fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
    fireEvent.change(screen.getByLabelText("Value"), {
      target: { value: "Ada" },
    });
    expect(screen.getByLabelText("Field")).toHaveValue("name");
    expect(screen.getByLabelText("Value")).toHaveValue("Ada");
  });

  it("switches field, operator, and a relative date", () => {
    renderChakra(<TreeHarness />);
    fireEvent.click(screen.getByText("Advanced"));
    fireEvent.click(screen.getByRole("button", { name: "Add condition" }));
    fireEvent.change(screen.getByLabelText("Field"), {
      target: { value: "age" },
    });
    fireEvent.change(screen.getByLabelText("Operator"), {
      target: { value: "between" },
    });
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "9" } });
    fireEvent.change(screen.getByLabelText("Field"), {
      target: { value: "hired" },
    });
    fireEvent.change(screen.getByLabelText("Operator"), {
      target: { value: "relative" },
    });
    fireEvent.change(screen.getByLabelText("Relative"), {
      target: { value: "last" },
    });
    fireEvent.change(screen.getByRole("spinbutton", { name: "Value" }), {
      target: { value: "14" },
    });
    expect(screen.getByRole("spinbutton", { name: "Value" })).toHaveValue(14);
  });
});

/**
 * The funnel on a column header claims "this column is filtered". A funnel that
 * lights up for a value the user cleared is worse than no funnel at all, so the
 * emptiness rules are asserted one shape at a time rather than trusted.
 */
describe("kit header filter trigger (chakra)", () => {
  const trigger = () =>
    document.querySelector('[data-adapttable-part="filter-header-trigger"]')!;

  it("stays quiet with no filter at all", () => {
    renderChakra(<TriggerHarness />);

    expect(trigger()).not.toHaveAttribute("data-active");
  });

  it.each([
    ["an empty string", ""],
    ["a null", null],
    ["an empty array", [] as string[]],
  ])("treats %s as no filter", (_name, value) => {
    renderChakra(<TriggerHarness extra={{ name: value as FilterValue }} />);

    expect(trigger()).not.toHaveAttribute("data-active");
  });

  it.each([
    ["a typed value", "Ada"],
    ["a non-empty array", ["a"] as string[]],
  ])("marks itself active for %s", (_name, value) => {
    renderChakra(<TriggerHarness extra={{ name: value as FilterValue }} />);

    expect(trigger()).toHaveAttribute("data-active");
  });

  // Opening the popover, and picking inside the multi-select widget, both need
  // the browser pointer and focus machinery Chakra's Ark overlays rely on — the
  // same gestures its filter-overlay suite has to skip. What jsdom can prove
  // here is the emptiness rules above, which are the part that decides whether
  // the funnel lies.
});
