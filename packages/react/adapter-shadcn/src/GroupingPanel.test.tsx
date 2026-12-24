import {
  type ColumnDef,
  createMemoryAdapter,
  useFrontendData,
} from "@adapttable/react";
import { render } from "@testing-library/react";
import { useMemo } from "react";
import { describe, expect, it } from "vitest";

import { shadcnClassNames } from "./classNames";
import { DataTable } from "./DataTable";
import { groupingPanel } from "./grouping-panel";

interface Row {
  id: string;
  team: string;
  status: string;
}

const columns: ColumnDef<Row>[] = [
  { key: "team", header: "Team", accessor: (row) => row.team },
  {
    key: "status",
    header: "Status",
    accessor: (row) => row.status,
    aggregatable: { default: "count", operations: ["count"] },
  },
];

function Harness({ mobile = false }: Readonly<{ mobile?: boolean }>) {
  const urlAdapter = useMemo(() => createMemoryAdapter(""), []);
  const source = useFrontendData({
    data: [{ id: "1", team: "Core", status: "Open" }],
    columns,
    urlAdapter,
  });
  return (
    <DataTable
      source={source}
      columns={columns}
      rowKey={(row) => row.id}
      forceMobile={mobile}
      features={[groupingPanel<Row>(["team"], {})]}
    />
  );
}

describe("shadcn grouping panel", () => {
  it.each([
    [false, "24px"],
    [true, "44px"],
  ])(
    "sizes an aggregation's remove button (phone: %s) to %s",
    (mobile, size) => {
      render(<Harness mobile={mobile} />);
      expect(
        document.querySelector(
          '[data-adapttable-part="grouping-aggregation-remove"]'
        )
      ).toHaveStyle({ minWidth: size, minHeight: size });
    }
  );

  it("re-exports the native panel with shadcn mappings on every new control", () => {
    render(<Harness />);

    expect(
      document.querySelector('[data-adapttable-part="grouping-panel"]')
    ).toHaveClass(...shadcnClassNames.groupingPanel.split(" "));
    expect(
      document.querySelector('[data-adapttable-part="grouping-chip-handle"]')
    ).toHaveClass(...shadcnClassNames.groupingChipHandle.split(" "));
    expect(
      document.querySelector('[data-adapttable-part="grouping-add"]')
    ).toHaveClass(...shadcnClassNames.groupingAdd.split(" "));
    expect(
      document.querySelector('[data-adapttable-part="grouping-aggregations"]')
    ).toHaveClass(...shadcnClassNames.groupingAggregations.split(" "));
    expect(
      document.querySelector(
        '[data-adapttable-part="grouping-aggregation-operation"]'
      )
    ).toHaveClass(...shadcnClassNames.groupingAggregationOperation.split(" "));

    expect(shadcnClassNames.columnMenuChoiceSelect).toContain(
      "focus-visible:ring-ring"
    );
  });
});
