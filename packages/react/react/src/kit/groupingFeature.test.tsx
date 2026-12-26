import { resetDevWarnings } from "@adapttable/core/binding";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { grouping as headlessGrouping } from "../features/grouping";
import { groupingPanel as headlessGroupingPanel } from "../features/grouping-panel";
import {
  grouping,
  NativeTable,
  type NativeTableProps,
  type Person,
} from "./nativeKit.test-utils";

const ROWS: readonly Person[] = [
  { id: "1", name: "Ada", team: "Core", age: 36, active: true, tags: [] },
  { id: "2", name: "Bob", team: "Web", age: 41, active: false, tags: [] },
];
const COLUMNS: ColumnDef<Person>[] = [
  { key: "name", header: "Name" },
  { key: "team", header: "Team" },
];

const table = (props: Partial<NativeTableProps> = {}) => (
  <NativeTable rows={ROWS} columns={COLUMNS} composes={[]} {...props} />
);

describe("a table without grouping()", () => {
  const warn = vi.fn<(message: string) => void>();
  beforeEach(() => {
    resetDevWarnings();
    warn.mockReset();
    vi.spyOn(console, "warn").mockImplementation(warn);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const said = () => warn.mock.calls.map(([message]) => message).join("\n");

  it("draws the rows ungrouped and names the feature a grouping source needs", () => {
    render(table({ url: "?groupBy=team" }));
    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(said()).toContain("grouping()");
    expect(said()).toContain("/grouping");
    expect(said()).toContain("source.groupBy");
  });

  it("names the feature a groupBy prop needs", () => {
    render(table({ groupBy: "team" }));
    expect(said()).toContain("`groupBy`");
    expect(said()).toContain("grouping()");
  });

  it("says nothing when the source asks for no groups", () => {
    render(table());
    expect(said()).not.toContain("grouping()");
  });

  it("names the kit's entry when the headless feature draws no headers", () => {
    render(table({ composes: [headlessGrouping("team")] }));
    expect(said()).toContain("group headers");
    expect(said()).toContain("/grouping");
  });

  it("names the panel's entry for the headless panel", () => {
    render(table({ composes: [headlessGroupingPanel(["team"])] }));
    expect(said()).toContain("groupingPanel()");
    expect(said()).toContain("/grouping-panel");
  });

  it("says nothing once the feature is composed", () => {
    render(table({ url: "?groupBy=team", composes: [grouping("team")] }));
    expect(said()).not.toContain("not applied without");
  });
});
