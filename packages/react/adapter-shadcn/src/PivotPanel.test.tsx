/** The pivot panel's shadcn look, and a host's own classes over it. */
import { fireEvent, render, screen } from "@testing-library/react";
import { type ComponentProps, useState } from "react";
import { describe, expect, it } from "vitest";

import { PivotPanel } from "./PivotPanel";

const FIELDS = [
  { key: "team", label: "Team" },
  { key: "amount", label: "Amount" },
];

type PanelProps = ComponentProps<typeof PivotPanel>;

function Panel({ classNames }: Readonly<Pick<PanelProps, "classNames">>) {
  const [config, setConfig] = useState<PanelProps["config"]>({
    rows: ["team"],
    columns: [],
    measures: [],
  });
  return (
    <PivotPanel
      fields={FIELDS}
      config={config}
      onChange={setConfig}
      classNames={classNames}
    />
  );
}

const part = (name: string) =>
  document.querySelector(`[data-adapttable-part="${name}"]`);

describe("PivotPanel (shadcn)", () => {
  it("draws its zones and fields in shadcn's look", () => {
    render(<Panel />);

    expect(part("pivot-zone")).toHaveClass("border");
    expect(part("pivot-field")).toHaveClass("font-medium");
  });

  it("gives a part the host's class and leaves the others their look", () => {
    render(<Panel classNames={{ pivotZone: "my-zone" }} />);

    expect(part("pivot-zone")).toHaveClass("my-zone");
    expect(part("pivot-zone")).not.toHaveClass("border");
    expect(part("pivot-field")).toHaveClass("font-medium");
  });

  it("still takes a field out of the rows", () => {
    render(<Panel />);

    fireEvent.click(screen.getByRole("button", { name: /Remove.*Team/ }));
    expect(part("pivot-field")).toBeNull();
  });
});
