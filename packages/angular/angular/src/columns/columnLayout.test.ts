/**
 * A passed column layout applies on a headless table, and on a kit's table
 * only while a layout feature is composed.
 */
import { type ColumnLayoutState, createMemoryAdapter } from "@adapttable/core";
import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";

import { injectDataTable, injectDataTableLean } from "../dataTable";
import { featureImplementation } from "../featureHost";
import { FEATURE_IMPLEMENTATIONS } from "../featureImplementations";
import {
  collapsibleColumnGroups,
  columnLayout,
  columnMenu,
  contextMenu,
  fitColumns,
  multiSort,
  resizableColumns,
  savedViews,
} from "../features/factories";
import { injectFrontendData } from "../source/frontendData";
import { ADAPTTABLE_URL_ADAPTER } from "../url/tableUrlState";

interface Row {
  id: string;
  name: string;
  note: string;
}

const COLUMNS = [
  { key: "name", header: "Name", renameable: true },
  { key: "note", header: "Note" },
  { key: "id", header: "Id" },
];
const LAYOUT: ColumnLayoutState = {
  hidden: ["note"],
  order: ["id", "name"],
  pinned: { id: "start" },
  widths: { name: 240 },
  names: { name: "Account owner" },
};

function tableWith(headless: boolean) {
  TestBed.configureTestingModule({
    providers: [
      { provide: ADAPTTABLE_URL_ADAPTER, useValue: createMemoryAdapter() },
    ],
  });
  return TestBed.runInInjectionContext(() => {
    const source = injectFrontendData<Row>({
      data: signal([{ id: "a", name: "Ada", note: "On leave" }]),
      getRowId: (row) => row.id,
      urlSync: false,
    });
    const options = {
      source,
      columns: COLUMNS,
      rowKey: (row: Row) => row.id,
      defaultColumnLayout: LAYOUT,
    };
    return headless
      ? injectDataTable<Row>(options)
      : injectDataTableLean<Row>({
          ...options,
          liveColumnLayout: signal(undefined),
        });
  });
}

describe("a passed column layout", () => {
  it("applies its hidden columns, order, pins and widths on a headless table", () => {
    const table = tableWith(true);

    expect(table.columns().map((column) => column.key)).toEqual(["id", "name"]);
    expect(table.layout().pinOffset("id")?.side).toBe("start");
    expect(table.layout().state.widths).toEqual({ name: 240 });
    expect(table.columns()[1]?.header).toBe("Account owner");
  });

  it("keeps the declared columns when no feature brings the layout", () => {
    const table = tableWith(false);

    expect(table.columns().map((column) => column.key)).toEqual([
      "name",
      "note",
      "id",
    ]);
    expect(table.columns()[0]?.header).toBe("Name");
    expect(table.layout().pinOffset("id")).toBeUndefined();
    expect(table.layout().state.widths).toEqual({});
  });
});

describe("a layout feature", () => {
  const brings = (feature: ReturnType<typeof columnLayout>) =>
    featureImplementation([feature], FEATURE_IMPLEMENTATIONS.columnLayout) !==
    undefined;

  it.each([
    ["columnLayout", columnLayout()],
    ["columnMenu", columnMenu()],
    ["resizableColumns", resizableColumns()],
    ["collapsibleColumnGroups", collapsibleColumnGroups()],
    ["contextMenu", contextMenu()],
    ["savedViews", savedViews({ storageKey: "views" })],
    ["fitColumns", fitColumns()],
  ])("%s brings what applies the layout", (_name, feature) => {
    expect(brings(feature)).toBe(true);
  });

  it("is not every feature", () => {
    expect(brings(multiSort())).toBe(false);
  });
});
