import {
  type ColumnDef,
  createMemoryAdapter,
  useFrontendData,
} from "@adapttable/react";
import { render } from "@testing-library/react";
import { useMemo } from "react";
import { describe, expect, it } from "vitest";

import { expectPressArea } from "../../react/test/kit/pressArea";
import { cards } from "./cards";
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
      features={[cards(), groupingPanel<Row>(["team"], {})]}
    />
  );
}

describe("shadcn grouping panel", () => {
  it("removes an aggregation from a 24 px press area", () => {
    render(<Harness mobile={false} />);
    expectPressArea(
      document.querySelector(
        '[data-adapttable-part="grouping-aggregation-remove"]'
      )
    );
  });

  it("removes an aggregation from a 44 px button on a phone", () => {
    render(<Harness mobile={true} />);
    expect(
      document.querySelector(
        '[data-adapttable-part="grouping-aggregation-remove"]'
      )
    ).toHaveStyle({ minWidth: "44px", minHeight: "44px" });
  });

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
