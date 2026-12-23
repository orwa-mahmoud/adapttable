/**
 * A passed column layout applies on a headless table, and on a kit's table
 * only while a layout feature is composed.
 */
import { type ColumnLayoutState, createMemoryAdapter } from "@adapttable/core";
import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";

import { injectDataTable } from "../dataTable";
import { injectFrontendData } from "../source/frontendData";
import { ADAPTTABLE_URL_ADAPTER } from "../url/tableUrlState";
import { appliesColumnLayout } from "./layoutFeatures";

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

function tableWith(applyColumnLayout?: boolean) {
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
    return injectDataTable<Row>({
      source,
      columns: COLUMNS,
      rowKey: (row) => row.id,
      defaultColumnLayout: LAYOUT,
      ...(applyColumnLayout === undefined ? {} : { applyColumnLayout }),
    });
  });
}

describe("a passed column layout", () => {
  it("applies its hidden columns, order, pins and widths on a headless table", () => {
    const table = tableWith();

    expect(table.columns().map((column) => column.key)).toEqual(["id", "name"]);
    expect(table.layout().pinOffset("id")?.side).toBe("start");
    expect(table.layout().state.widths).toEqual({ name: 240 });
  });

  it("keeps the declared columns, under the layout's display names, when it does not apply", () => {
    const table = tableWith(false);

    expect(table.columns().map((column) => column.key)).toEqual([
      "name",
      "note",
      "id",
    ]);
    expect(table.columns()[0]?.header).toBe("Account owner");
    expect(table.layout().pinOffset("id")).toBeUndefined();
    expect(table.layout().state.widths).toEqual({});
  });
});

describe("appliesColumnLayout", () => {
  it("holds once a feature that applies the layout is composed", () => {
    expect(appliesColumnLayout([{ id: "column-layout" }])).toBe(true);
    expect(appliesColumnLayout([{ id: "column-menu" }])).toBe(true);
    expect(appliesColumnLayout([{ id: "multi-sort" }, {}])).toBe(false);
    expect(appliesColumnLayout([])).toBe(false);
  });
});
