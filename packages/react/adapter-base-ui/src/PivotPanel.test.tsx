/**
 * The pivot panel in this kit.
 *
 * Core decides the zones, the ordering and which move controls exist; these
 * tests check that this kit's controls actually drive them — and, above all,
 * that the whole panel works from the keyboard, which is the promise a
 * drag-only pivot UI breaks.
 */
import { type PivotConfig } from "@adapttable/react/adapter";
import { EMPTY_PIVOT_CONFIG } from "@adapttable/react/pivot";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { PivotPanel } from "./components/PivotPanel";

function Wrapper({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

const FIELDS = [
  { key: "region", label: "Region" },
  { key: "team", label: "Team" },
  { key: "amount", label: "Amount" },
];

function Harness({
  initial = EMPTY_PIVOT_CONFIG,
  onConfig,
}: {
  initial?: PivotConfig;
  onConfig?: (next: PivotConfig) => void;
}) {
  const [config, setConfig] = useState(initial);
  return (
    <Wrapper>
      <PivotPanel
        fields={FIELDS}
        config={config}
        onChange={(next) => {
          onConfig?.(next);
          setConfig(next);
        }}
      />
    </Wrapper>
  );
}

const zone = (name: string) => screen.getByRole("group", { name });

describe("PivotPanel", () => {
  it("renders the three zones with this kit's controls", () => {
    render(<Harness />);

    expect(zone("Rows")).toBeInTheDocument();
    expect(zone("Columns")).toBeInTheDocument();
    expect(zone("Measures")).toBeInTheDocument();
    expect(
      document.querySelector('[data-adapttable-part="pivot-panel"]')
    ).not.toBeNull();
  });

  it("carries the part names every adapter shares", () => {
    render(<Harness initial={{ ...EMPTY_PIVOT_CONFIG, rows: ["team"] }} />);

    expect(
      document.querySelectorAll('[data-adapttable-part="pivot-zone"]')
    ).toHaveLength(3);
    expect(
      document.querySelectorAll('[data-adapttable-part="pivot-field"]')
    ).toHaveLength(1);
  });

  it("moves a field with the keyboard alone", () => {
    render(
      <Harness initial={{ ...EMPTY_PIVOT_CONFIG, rows: ["region", "team"] }} />
    );

    const up = screen.getByRole("button", { name: "Move up: Team" });
    act(() => up.focus());
    expect(up).toHaveFocus();
    fireEvent.click(up);

    const fields = [
      ...zone("Rows").querySelectorAll('[data-adapttable-part="pivot-field"]'),
    ].map((element) => element.textContent);
    expect(fields[0]).toContain("Team");
  });

  it("offers no move-up on the first field", () => {
    render(
      <Harness initial={{ ...EMPTY_PIVOT_CONFIG, rows: ["region", "team"] }} />
    );

    expect(screen.getByRole("button", { name: "Move up: Team" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Move up: Region" })
    ).toBeDisabled();
  });

  it("removes a field", () => {
    render(<Harness initial={{ ...EMPTY_PIVOT_CONFIG, rows: ["team"] }} />);

    fireEvent.click(screen.getByRole("button", { name: "Remove field: Team" }));

    expect(
      document.querySelectorAll('[data-adapttable-part="pivot-field"]')
    ).toHaveLength(0);
  });

  it("shows the add control's placeholder, never the empty sentinel", () => {
    render(<Harness />);

    // The wrapper maps the cleared value onto a token because this kit's
    // Select forbids an empty item value; a list with no empty CHOICE has no
    // such item, and naming it printed the token where "Add field" belongs.
    const add = zone("Rows").querySelector('[aria-label="Add field"]');
    expect(add?.textContent).toContain("Add field");
    expect(add?.textContent).not.toContain("__adapttable_empty__");
  });

  it("puts an aggregation chooser on a measure", () => {
    render(
      <Harness
        initial={{
          ...EMPTY_PIVOT_CONFIG,
          measures: [{ key: "amount", agg: "sum" }],
        }}
      />
    );

    expect(
      zone("Measures").querySelector('[aria-label="Aggregation"]')
    ).not.toBeNull();
    expect(screen.getAllByText("Sum")).not.toHaveLength(0);
  });

  it("adds the field the reader picks and changes a measure's aggregation", () => {
    const onConfig = vi.fn();
    render(
      <Harness
        onConfig={onConfig}
        initial={{
          ...EMPTY_PIVOT_CONFIG,
          measures: [{ key: "amount", agg: "sum" }],
        }}
      />
    );
    const pick = (area: string, name: string, option: string) => {
      const control = within(zone(area)).getByRole("combobox", { name });
      fireEvent.click(control);
      const entry = screen.getByRole("option", { name: option });
      fireEvent.pointerDown(entry);
      fireEvent.click(entry);
    };

    pick("Rows", "Add field", "Region");
    expect(onConfig).toHaveBeenLastCalledWith(
      expect.objectContaining({ rows: ["region"] })
    );

    pick("Measures", "Aggregation", "Average");
    expect(onConfig).toHaveBeenLastCalledWith(
      expect.objectContaining({ measures: [{ key: "amount", agg: "avg" }] })
    );
  });
});
