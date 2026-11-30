import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ExtraFilters } from "../contracts/columns";
import type { TableRuntimeView } from "../features/tableRuntime";
import { defaultFilterRegistry } from "../filters/filterBuiltins";
import { filterStateKeys, RANGE_SUFFIXES } from "../filters/filterDefs";
import { resetDevWarnings } from "../utils/devWarn";
import { filterControlOf } from "./controls";

interface Row {
  id: string;
  status: string;
  hiredAt: string;
  budget: number;
}

function bag() {
  const extra: ExtraFilters = {};
  const query = {
    extra,
    setExtras(patch: ExtraFilters) {
      Object.assign(extra, patch);
    },
  };
  return { extra, query };
}

function view(partial: {
  filterDefs: TableRuntimeView<Row>["filterDefs"];
  query?: object;
}): TableRuntimeView<Row> {
  return {
    rows: [],
    getRowId: (row: Row) => row.id,
    rowLabel: (row: Row) => row.id,
    filterRegistry: defaultFilterRegistry,
    ...partial,
  } as unknown as TableRuntimeView<Row>;
}

beforeEach(() => {
  resetDevWarnings();
  vi.restoreAllMocks();
});

describe("filterControlOf", () => {
  it("warns and changes nothing before the table has mounted", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const control = filterControlOf<Row>(undefined, "status");
    expect(control.ready).toBe(false);
    control.set("unpaid");
    control.clear();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining(
        "filterControlOf: the linked table has not mounted — compose link.feature in its features"
      )
    );
  });

  it("warns once for an undeclared key and leaves the bag alone", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { extra, query } = bag();
    const control = filterControlOf(
      view({
        filterDefs: [{ key: "team", type: "select", label: "Team" }],
        query,
      }),
      "status"
    );
    expect(control.ready).toBe(false);
    control.set("unpaid");
    expect(extra).toEqual({});
    filterControlOf(
      view({
        filterDefs: [{ key: "team", type: "select", label: "Team" }],
        query,
      }),
      "status"
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain(
      'filter "status" is not declared'
    );
    expect(warn.mock.calls[0]?.[0]).toContain("team");
  });

  it("reads a static select and writes its key", () => {
    const { extra, query } = bag();
    const options = [
      { value: "unpaid", label: "Unpaid" },
      { value: "paid", label: "Paid" },
    ];
    const control = filterControlOf(
      view({
        filterDefs: [
          { key: "status", type: "select", label: "Status", options },
        ],
        query,
      }),
      "status"
    );
    expect(control.ready).toBe(true);
    expect(control.label).toBe("Status");
    expect(control.options).toBe(options);
    expect(control.loadingOptions).toBe(false);
    expect(control.active).toBe(false);
    control.set("unpaid");
    const next = filterControlOf(
      view({
        filterDefs: [
          { key: "status", type: "select", label: "Status", options },
        ],
        query: { ...query, extra },
      }),
      "status"
    );
    expect(next.value).toBe("unpaid");
    expect(next.active).toBe(true);
    next.clear();
    expect(extra.status).toBeUndefined();
  });

  it("reports a loader as loading and an already loaded list as options", () => {
    const loader = () => Promise.resolve([{ value: "a", label: "A" }]);
    const loading = filterControlOf(
      view({
        filterDefs: [{ key: "status", type: "select", options: loader }],
        query: bag().query,
      }),
      "status"
    );
    expect(loading.options).toEqual([]);
    expect(loading.loadingOptions).toBe(true);
    const loaded = [{ value: "unpaid", label: "Unpaid" }];
    const ready = filterControlOf(
      view({
        filterDefs: [{ key: "status", type: "select", options: loaded }],
        query: bag().query,
      }),
      "status"
    );
    expect(ready.options).toBe(loaded);
    expect(ready.loadingOptions).toBe(false);
  });

  it("uses the range suffix keys, which are not index 0 and 1 for a number range", () => {
    const dateKeys = filterStateKeys(
      { key: "hiredAt", type: "dateRange" },
      defaultFilterRegistry
    );
    const numberKeys = filterStateKeys(
      { key: "budget", type: "numberRange" },
      defaultFilterRegistry
    );
    expect(dateKeys[0]).toBe("hiredAt" + RANGE_SUFFIXES.dateRange.start);
    expect(dateKeys[1]).toBe("hiredAt" + RANGE_SUFFIXES.dateRange.end);
    expect(numberKeys[0]).toBe("budget");
    expect(numberKeys[1]).not.toBe("budget" + RANGE_SUFFIXES.numberRange.end);

    const { extra, query } = bag();
    const control = filterControlOf(
      view({
        filterDefs: [{ key: "budget", type: "numberRange", label: "Budget" }],
        query,
      }),
      "budget"
    );
    control.range?.setStart(10);
    control.range?.setEnd(20);
    expect(extra.budgetMin).toBe(10);
    expect(extra.budgetMax).toBe(20);
    expect(extra.budget).toBeUndefined();
    control.range?.setStart(undefined);
    expect(extra.budgetMin).toBeUndefined();
    expect(extra.budgetMax).toBe(20);
  });
});
