import {
  defaultFilterRegistry,
  type FilterDef,
  type QueryFilterGroup,
} from "@adapttable/react/adapter";
import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { chooseOption } from "../choose-option.test-utils";
import { renderAntd } from "../test-utils";
import { FilterTreeBuilder } from "./FilterTreeBuilder";

interface Row {
  name: string;
  age: number;
  hired: string;
}

const DEFS: FilterDef<Row>[] = [
  { key: "name", type: "text", label: "Name" },
  { key: "age", type: "numberRange", label: "Age" },
  { key: "hired", type: "dateRange", label: "Hired" },
];

function Harness({
  onTree,
  initial,
}: Readonly<{
  onTree: (tree: QueryFilterGroup | undefined) => void;
  initial?: QueryFilterGroup;
}>) {
  const [filterTree, setFilterTree] = useState(initial);
  return (
    <FilterTreeBuilder
      defs={DEFS}
      source={{
        filterTree,
        setFilterTree: (next) => {
          onTree(next);
          setFilterTree(next);
        },
      }}
      registry={defaultFilterRegistry}
    />
  );
}

describe("choices in the advanced filter (antd)", () => {
  it("asks for what the chosen field and operator need", () => {
    const onTree = vi.fn();
    renderAntd(<Harness onTree={onTree} />);
    fireEvent.click(screen.getByText("Advanced"));
    fireEvent.click(screen.getByRole("button", { name: "Add condition" }));

    chooseOption("Field", "Age");
    chooseOption("Operator", "Between");
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "9" } });
    expect(onTree).toHaveBeenLastCalledWith(
      expect.objectContaining({
        conditions: [expect.objectContaining({ key: "age", op: "between" })],
      })
    );
  });

  it("asks how many days a relative date counts", () => {
    const onTree = vi.fn();
    renderAntd(
      <Harness
        onTree={onTree}
        initial={{
          combinator: "and",
          conditions: [{ key: "hired", op: "relative", value: "today" }],
        }}
      />
    );
    fireEvent.click(screen.getByText("Advanced"));
    chooseOption("Relative", "Last N days");
    fireEvent.change(screen.getByRole("spinbutton", { name: "Value" }), {
      target: { value: "14" },
    });
    expect(screen.getByRole("spinbutton", { name: "Value" })).toHaveValue("14");
    expect(onTree).toHaveBeenLastCalledWith(
      expect.objectContaining({
        conditions: [expect.objectContaining({ key: "hired", op: "relative" })],
      })
    );
  });
});
