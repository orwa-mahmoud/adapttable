/** A cell's attribute record keeps its identity until the cell changes. */
import type { TableSource } from "@adapttable/core";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, expect, it } from "vitest";

import { ADAPTTABLE_CONTEXT_MENU } from "../actions/tableContextMenu";
import type { AdaptTableFeature } from "../featureHost";
import { editing } from "../features/editing";
import { columnLayout, selection } from "../features/factories";
import { injectFrontendData } from "../source/frontendData";
import { AdaptDataTableShell } from "./dataTableShell";

interface Row {
  id: string;
  name: string;
}

@Component({
  template: "",
  providers: [
    { provide: ADAPTTABLE_CONTEXT_MENU, useFactory: () => signal(null) },
  ],
})
class Shell extends AdaptDataTableShell<Row> {
  readonly current = this.view;
}

async function mount(
  isCellFlashing?: (id: string, key: string) => boolean,
  features: readonly AdaptTableFeature[] = []
) {
  const columns = [{ key: "name" }, { key: "id" }];
  const base = TestBed.runInInjectionContext(() =>
    injectFrontendData({
      data: [
        { id: "one", name: "Ada" },
        { id: "two", name: "Grace" },
      ],
      columns,
      urlSync: false,
    })
  );
  const fixture = TestBed.createComponent(Shell);
  fixture.componentRef.setInput("source", signal<TableSource<Row>>(base()));
  fixture.componentRef.setInput("columns", columns);
  fixture.componentRef.setInput("rowKey", (row: Row) => row.id);
  fixture.componentRef.setInput("urlSync", false);
  fixture.componentRef.setInput("features", features);
  if (isCellFlashing) {
    fixture.componentRef.setInput("isCellFlashing", isCellFlashing);
  }
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const view = () => {
    const current = fixture.componentInstance.current();
    if (!current) throw new Error("the shell has no view");
    return current;
  };
  const cell = (row = 0, col = 0) => {
    const column = view().table.columns()[col];
    if (!column) throw new Error(`no column ${String(col)}`);
    return view().markedCellAttrs(column, row, col, row === 0 ? "one" : "two");
  };
  return { fixture, view, cell };
}

describe("a body cell's attributes", () => {
  it("are one record for the cells of a column", async () => {
    const { cell } = await mount();
    expect(cell(1)).toBe(cell(0));
    expect(cell(0, 1)).not.toBe(cell(0));
  });

  it("are the same record after a change that does not touch the cell", async () => {
    const { fixture, cell } = await mount();
    const before = cell();
    fixture.componentRef.setInput("searchPlaceholder", "Find a person");
    await fixture.whenStable();
    expect(cell()).toBe(before);
  });

  it("follow a new column width", async () => {
    const { fixture, view, cell } = await mount(undefined, [columnLayout()]);
    const before = cell();
    view().table.layout().setWidth("name", 240);
    await fixture.whenStable();
    expect(cell()).not.toBe(before);
    expect(JSON.stringify(cell().style)).toContain("240");
  });

  it("are the same records while a resized box holds the same columns", async () => {
    const { fixture, view, cell } = await mount(undefined, [columnLayout()]);
    view().table.layout().setPinned("id", "start");
    view().table.reportPinBoxWidth(900);
    await fixture.whenStable();
    const [first, second, row] = [
      cell(),
      cell(1),
      view().bodyCells().get("one"),
    ];
    view().table.reportPinBoxWidth(890);
    await fixture.whenStable();
    expect(view().bodyCells().get("one")).toBe(row);
    expect(cell()).toBe(first);
    expect(cell(1)).toBe(second);
  });

  it("flash through a host function that reads no signal", async () => {
    let flashing = false;
    const { cell } = await mount((id) => flashing && id === "one");
    const resting = cell();
    expect(resting["data-flash"]).toBeUndefined();
    flashing = true;
    expect(cell()["data-flash"]).toBe("");
    expect(cell(1)["data-flash"]).toBeUndefined();
    flashing = false;
    expect(cell()).toBe(resting);
  });
});

describe("a row's cell props", () => {
  it("stay the same objects when another row is selected", async () => {
    const { fixture, view } = await mount(undefined, [
      selection(),
      editing(() => undefined),
    ]);
    const body = view().body();
    const cell = view().editableCells?.().get("one:name");
    const actions = view().actionsCells().get("one");
    expect(cell).toBeDefined();
    view().selection?.toggle("two");
    await fixture.whenStable();
    expect(view().body()).not.toBe(body);
    expect(view().editableCells?.().get("one:name")).toBe(cell);
    expect(view().actionsCells().get("one")).toBe(actions);
  });
});
