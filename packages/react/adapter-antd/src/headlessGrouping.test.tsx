import {
  grouping as headlessGrouping,
  groupingPanel as headlessGroupingPanel,
  type TableFeature,
} from "@adapttable/react/features";
import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "./DataTable";
import { grouping } from "./grouping";
import { groupingPanel } from "./grouping-panel";
import { renderAntd } from "./test-utils";

interface Row {
  id: string;
  name: string;
  team: string;
}

const ROWS: Row[] = [
  { id: "1", name: "Ada", team: "Core" },
  { id: "2", name: "Bob", team: "Web" },
];
const COLUMNS = [
  { key: "name", header: "Name", accessor: (row: Row) => row.name },
  { key: "team", header: "Team", accessor: (row: Row) => row.team },
];

const mount = (feature: TableFeature<Row>) =>
  renderAntd(
    <DataTable
      data={ROWS}
      columns={COLUMNS}
      rowKey={(row) => row.id}
      urlSync={false}
      features={[feature]}
    />
  );

const groupRows = () =>
  document.querySelectorAll('[data-adapttable-part="group-row"]');

describe("grouping without the kit's group rows", () => {
  const warn = vi.fn<(message: string) => void>();
  beforeEach(() => {
    warn.mockReset();
    vi.spyOn(console, "warn").mockImplementation(warn);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  const said = () => warn.mock.calls.map(([message]) => message).join("\n");

  it.each([
    ["grouping", headlessGrouping("team"), "/grouping"],
    ["groupingPanel", headlessGroupingPanel<Row>(["team"]), "/grouping-panel"],
  ])(
    "draws every row for the shared %s() and names the kit's",
    (name, feature, entry) => {
      mount(feature);
      expect(screen.getByText("Ada")).toBeInTheDocument();
      expect(screen.getByText("Bob")).toBeInTheDocument();
      expect(groupRows()).toHaveLength(0);
      expect(said()).toContain(`${name}()`);
      expect(said()).toContain(entry);
    }
  );

  it.each([
    ["grouping", grouping("team")],
    ["groupingPanel", groupingPanel<Row>(["team"])],
  ])(
    "draws the groups for the kit's %s() and says nothing",
    (_name, feature) => {
      mount(feature);
      expect(groupRows()).toHaveLength(2);
      expect(said()).not.toContain("not applied without");
    }
  );
});
