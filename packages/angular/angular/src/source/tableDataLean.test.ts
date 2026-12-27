/**
 * The data controller a composing table uses: filters are built only with
 * the engine the table hands it.
 */
import {
  createMemoryAdapter,
  type FilterDef,
  type FilterEngine,
  type TableSource,
} from "@adapttable/core";
import { FILTER_ENGINE_IMPL } from "@adapttable/core/binding";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { beforeEach, describe, expect, it } from "vitest";

import type { ColumnDef } from "../columnDef";
import { ADAPTTABLE_URL_ADAPTER } from "../url/tableUrlState";
import type { TableDataOptions } from "./tableData";
import { injectTableDataLean } from "./tableDataLean";

interface Row {
  id: string;
  team: string;
}

const ROWS: Row[] = [
  { id: "1", team: "Core" },
  { id: "2", team: "Web" },
  { id: "3", team: "Core" },
];

const COLUMNS: ColumnDef<Row>[] = [
  { key: "id", accessor: (row) => row.id },
  { key: "team", accessor: (row) => row.team },
];

const FILTERS: FilterDef<Row>[] = [
  { key: "team", type: "text", label: "Team" },
];

/** A table's options, with the engine read live as its features change. */
function options(
  engine: () => FilterEngine | undefined
): TableDataOptions<Row> {
  return {
    data: ROWS,
    columns: COLUMNS,
    getRowId: (row) => row.id,
    filters: FILTERS,
    urlSync: false,
    get engine() {
      return engine();
    },
  };
}

@Component({ template: "" })
class Host {
  /** Whether the filters feature is composed. */
  readonly composed = signal(false);
  readonly plain = injectTableDataLean<Row>(options(() => undefined));
  readonly live = injectTableDataLean<Row>(
    options(() => (this.composed() ? FILTER_ENGINE_IMPL : undefined))
  );
}

async function mount() {
  const fixture = TestBed.createComponent(Host);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    host: fixture.componentInstance,
    settle: () => fixture.whenStable(),
  };
}

const ids = (source: TableSource<Row>) => source.rows.map((row) => row.id);

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      { provide: ADAPTTABLE_URL_ADAPTER, useValue: createMemoryAdapter() },
    ],
  });
});

describe("injectTableDataLean", () => {
  it("builds no filter without an engine", async () => {
    const { host, settle } = await mount();
    expect(host.plain.runtime().defs).toEqual([]);
    host.plain.source().setExtra("team", "Web");
    await settle();
    expect(ids(host.plain.source())).toEqual(["1", "2", "3"]);
  });

  it("filters once the table hands it an engine", async () => {
    const { host, settle } = await mount();
    expect(host.live.runtime().defs).toEqual([]);
    host.composed.set(true);
    await settle();
    expect(host.live.runtime().defs.map((def) => def.key)).toEqual(["team"]);
    host.live.source().setExtra("team", "Web");
    await settle();
    expect(ids(host.live.source())).toEqual(["2"]);
  });
});
